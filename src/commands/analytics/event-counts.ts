import { EVENTS_GROUP_BY_TOKENS, type EventCountsInput } from '@brew.new/sdk'
import type { components } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { CliUsageError } from '../../lib/errors'
import {
  asSdkInput,
  flagString,
  INPUT_FLAG,
  mergeInput,
  readJsonFlag,
} from '../../lib/input'
import { renderTable } from '../../lib/output'
import { rawRequest } from '../../lib/raw-request'

const REFUSED_KEYS: Readonly<Record<string, string>> = {
  cursor: 'A grouped count is not paged; drop `cursor`.',
  automationRunId:
    '`groupBy` and `bucket` count email events and do not combine with `automationRunId`.',
}

const route = { method: 'GET', path: '/v1/analytics/events' } as const

export const analyticsEventCountsCommand = defineCommand({
  path: ['analytics', 'event-counts'],
  summary:
    'Count email events per field and/or period (clicks per link, events per day, unsubscribe reasons)',
  sdkMethod: 'analytics.eventCounts',
  route,
  commandClass: 'read',
  flags: [
    {
      flag: '--group-by <fields>',
      summary: `One or two comma-separated fields: ${EVENTS_GROUP_BY_TOKENS.join(', ')}`,
    },
    {
      flag: '--bucket <period>',
      summary:
        'Count per day, week (Monday start) or month, in UTC unless --time-zone is set',
    },
    {
      flag: '--time-zone <tz>',
      summary:
        'IANA time zone the --bucket periods start in, e.g. America/New_York',
    },
    {
      flag: '--since <datetime>',
      summary:
        'Window start (ISO-8601); default 7 days ago, or the whole send with --send-id',
    },
    { flag: '--until <datetime>', summary: 'Window end (ISO-8601)' },
    {
      flag: '--event-type <type>',
      summary:
        'Only one email event type, spelled exactly (e.g. clicked, not click)',
    },
    { flag: '--send-id <sendId>', summary: 'Only one send' },
    { flag: '--email-id <emailId>', summary: 'Only one design' },
    {
      flag: '--recipient <rules>',
      summary:
        'CSV of recipient rules (max 10): an address, @domain, or substring; prefix ! to exclude',
    },
    INPUT_FLAG,
  ],
  examples: [
    'brew-cli analytics event-counts --send-id snd_123 --event-type clicked --group-by link',
    'brew-cli analytics event-counts --group-by eventType --bucket day',
    'brew-cli analytics event-counts --bucket day --time-zone America/New_York',
    'brew-cli analytics event-counts --group-by unsubscribeReason --json',
  ],
  run: async ({ ctx, flags }) => {
    const base = await readJsonFlag(ctx, flags.input, '--input')
    const input = mergeInput(base, {
      groupBy: flagString(flags.groupBy),
      bucket: flagString(flags.bucket),
      timeZone: flagString(flags.timeZone),
      from: flagString(flags.since),
      to: flagString(flags.until),
      eventType: flagString(flags.eventType),
      sendId: flagString(flags.sendId),
      emailId: flagString(flags.emailId),
      recipient: flagString(flags.recipient),
    })
    if (input.groupBy === undefined && input.bucket === undefined) {
      throw new CliUsageError(
        'Pass --group-by, --bucket, or both (`analytics events` lists the rows).'
      )
    }
    if (input.timeZone !== undefined && input.bucket === undefined) {
      throw new CliUsageError(
        '`--time-zone` sets where each `--bucket` period starts; pass --bucket day, week or month with it.'
      )
    }
    for (const [key, reason] of Object.entries(REFUSED_KEYS)) {
      if (input[key] !== undefined) {
        throw new CliUsageError(reason)
      }
    }
    const { limit: _pageSize, ...counted } = input
    const query = {
      ...counted,
      ...(counted.groupBy === undefined
        ? {}
        : { groupBy: toFieldList(counted.groupBy) }),
    }
    const body: EventCounts =
      input.timeZone === undefined
        ? await ctx
            .client()
            .analytics.eventCounts(asSdkInput<EventCountsInput>(query))
        : await rawRequest<EventCounts>(ctx, {
            ...route,
            query: toQueryStrings(query),
          })
    return { data: body, human: renderCounts(body) }
  },
})

function toFieldList(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value
  }
  return value
    .split(',')
    .map((field) => field.trim())
    .filter((field) => field !== '')
}

function toQueryStrings(
  input: Readonly<Record<string, unknown>>
): Readonly<Record<string, string | undefined>> {
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      value === undefined ? undefined : String(value),
    ])
  )
}

type EventCounts = components['schemas']['EventsBreakdownResponse']

function renderCounts(body: EventCounts): string {
  const coverage = body.truncated
    ? `Partial results${body.coveredFrom ? ` (counted from ${body.coveredFrom})` : ''}. Narrow the window with --since and --until.`
    : ''
  if (body.groups.length === 0) {
    if (coverage) return `${coverage} No groups in the scanned range.`
    return `No events counted (total ${body.count}).`
  }
  const rows = body.groups.map((group) => ({
    group: Object.entries(group.key ?? {})
      .map(([field, value]) => `${field}=${String(value)}`)
      .join(' '),
    ...(group.bucket === undefined ? {} : { bucket: group.bucket }),
    count: group.count,
    ...(group.recipients === undefined ? {} : { recipients: group.recipients }),
  }))
  const table = renderTable(rows, [
    ...(rows.some((row) => row.group !== '')
      ? [{ key: 'group', header: 'GROUP' }]
      : []),
    ...(rows.some((row) => 'bucket' in row)
      ? [{ key: 'bucket', header: 'PERIOD' }]
      : []),
    { key: 'count', header: 'COUNT' },
    ...(rows.some((row) => 'recipients' in row)
      ? [{ key: 'recipients', header: 'RECIPIENTS' }]
      : []),
  ])
  const footer = [
    `total ${body.count}`,
    body.otherCount > 0 ? `${body.otherCount} in unlisted groups` : '',
    coverage,
  ]
    .filter(Boolean)
    .join(' · ')
  return `${table}\n${footer}`
}
