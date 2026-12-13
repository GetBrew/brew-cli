import type { SendEmailInput } from '@brew.new/sdk'
import { enforceStdinConfirmation } from '../../lib/confirm'
import { defineCommand } from '../../lib/define-command'
import { CliUsageError } from '../../lib/errors'
import {
  asSdkInput,
  flagString,
  IDEMPOTENCY_FLAG,
  INPUT_FLAG,
  mergeInput,
  readJsonFlag,
  requestOptions,
  toStringArray,
} from '../../lib/input'

export const emailsSendCommand = defineCommand({
  path: ['emails', 'send'],
  summary: 'Send an email: a real campaign, or a safe test with --test',
  sdkMethod: 'emails.send',
  route: { method: 'POST', path: '/v1/sends' },
  commandClass: 'destructive',
  args: [{ name: 'emailId', summary: 'Design id to send', isRequired: true }],
  flags: [
    {
      flag: '--test',
      summary:
        'Test delivery to --to only (a teammate with access to the brand, or an address on a verified sending domain of the brand; your own address counts as a teammate address); skips the confirmation gate',
    },
    {
      flag: '--to <emails...>',
      summary:
        'Recipient(s): one address, required for --test; an ad-hoc list for campaigns',
    },
    { flag: '--subject <text>', summary: 'Subject line' },
    { flag: '--audience <audienceId>', summary: 'Campaign audience segment' },
    { flag: '--domain <domainId>', summary: 'Verified sending domain id' },
    {
      flag: '--gmail <connectionId>',
      summary:
        'Send to opted-in recipients through Gmail. Copy the connection ID shown in Brew. Omit --domain.',
    },
    {
      flag: '--stop-at <iso>',
      summary: 'Stop sending remaining Gmail messages at this ISO-8601 time',
    },
    {
      flag: '--schedule-at <iso>',
      summary: 'Schedule the campaign for an ISO-8601 time (default: now)',
    },
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
  ],
  examples: [
    'brew-cli emails send eml_1 --test --to you@company.com --subject "Preview"',
    'brew-cli emails send eml_1 --subject "Fall sale" --domain dom_1 --audience aud_1 --yes',
    'brew-cli emails send eml_1 --subject "Subscriber news" --gmail conn_1 --audience aud_1',
    'brew-cli emails send eml_1 --subject "Fall sale" --domain dom_1 --audience aud_1 --schedule-at 2026-09-01T09:00:00Z --yes',
  ],
  confirmSummary: ({ args, flags }) => {
    if (flags.input === '-') {
      return
    }
    const inline = parseInlineInput(flags.input)
    const isTest = flags.test === true || inline?.test === true
    if (isTest) {
      return
    }
    const audience = flagString(flags.audience) ?? asString(inline?.audienceId)
    const scheduleAt =
      flagString(flags.scheduleAt) ?? asString(inline?.scheduledAt)
    const recipients = toStringArray(flags.to) ?? asRecipients(inline?.to)
    let target = 'its recipients'
    if (audience !== undefined) {
      target = `audience ${audience}`
    } else if (recipients !== undefined) {
      target = `${recipients.length} listed recipient(s)`
    }
    const timing = scheduleAt === undefined ? 'now' : `at ${scheduleAt}`
    const gmail = flagString(flags.gmail) ?? gmailConnectionId(inline?.delivery)
    const stopAt = flagString(flags.stopAt) ?? asString(inline?.stopAt)
    const sender = gmail ? ` via Gmail connection ${gmail}` : ''
    const deadline = stopAt ? `, stopping at ${stopAt}` : ''
    return `Send email ${args.emailId ?? ''} as a REAL campaign to ${target}${sender} ${timing}${deadline}. Real recipients receive it; this cannot be undone.`
  },
  run: async ({ ctx, args, flags }) => {
    const base = await readJsonFlag(ctx, flags.input, '--input')
    const connectionId = flagString(flags.gmail)
    const input = mergeInput(base, {
      emailId: args.emailId,
      test: flags.test === true ? true : undefined,
      subject: flagString(flags.subject),
      to: collapseRecipients(toStringArray(flags.to)),
      audienceId: flagString(flags.audience),
      domainId: flagString(flags.domain),
      delivery:
        connectionId === undefined
          ? undefined
          : { provider: 'gmail', connectionId },
      stopAt: flagString(flags.stopAt),
      scheduledAt: flagString(flags.scheduleAt),
    })
    await enforceStdinConfirmation(
      emailsSendCommand,
      { ctx, args, flags },
      input
    )
    if (typeof input.subject !== 'string' || input.subject === '') {
      throw new CliUsageError(
        '--subject is required (or provide it via --input).'
      )
    }
    if (input.test === true && input.to === undefined) {
      throw new CliUsageError('--to is required for a --test send.')
    }
    validateDelivery(input)
    const result = await ctx
      .client()
      .emails.send(asSdkInput<SendEmailInput>(input), requestOptions(flags))
    return { data: result }
  },
})

function gmailConnectionId(delivery: unknown): string | undefined {
  if (
    delivery &&
    typeof delivery === 'object' &&
    'provider' in delivery &&
    delivery.provider === 'gmail' &&
    'connectionId' in delivery
  ) {
    return asString(delivery.connectionId)?.trim()
  }
}

function gmailInstant(value: unknown, flag: string): number {
  const iso = asString(value) ?? ''
  const instant = Date.parse(iso)
  const calendarDate = iso.slice(0, 10)
  if (
    !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      iso
    ) ||
    !Number.isFinite(instant) ||
    new Date(calendarDate).toISOString().slice(0, 10) !== calendarDate
  ) {
    throw new CliUsageError(
      `${flag} requires an ISO-8601 timestamp with a UTC offset or Z.`
    )
  }
  return instant
}

function validateDelivery(input: Readonly<Record<string, unknown>>): void {
  if (input.delivery === undefined) {
    if (input.stopAt !== undefined) {
      throw new CliUsageError('--stop-at requires Gmail delivery.')
    }
    if (input.test !== true && !asString(input.domainId)) {
      throw new CliUsageError('Campaign sends require --domain or --gmail.')
    }
    return
  }
  if (!gmailConnectionId(input.delivery)) {
    throw new CliUsageError('Provide the Gmail connection ID shown in Brew.')
  }
  if (
    input.test === true ||
    input.domainId !== undefined ||
    input.from !== undefined ||
    input.smartSend === true ||
    input.gradualSend !== undefined
  ) {
    throw new CliUsageError(
      'Gmail campaigns cannot use --test, --domain, from, smartSend or gradualSend.'
    )
  }
  const start =
    input.scheduledAt === undefined
      ? undefined
      : gmailInstant(input.scheduledAt, '--schedule-at')
  if (input.stopAt !== undefined) {
    const end = gmailInstant(input.stopAt, '--stop-at')
    if (start !== undefined && end <= start) {
      throw new CliUsageError('--stop-at must be after --schedule-at.')
    }
  }
}

function collapseRecipients(
  values: readonly string[] | undefined
): string | readonly string[] | undefined {
  if (values === undefined) {
    return
  }
  const [first] = values
  return values.length === 1 && first !== undefined ? first : values
}

function parseInlineInput(value: unknown): Record<string, unknown> | undefined {
  if (typeof value !== 'string' || value === '-') {
    return
  }
  try {
    const parsed: unknown = JSON.parse(value)
    return parsed !== null && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : undefined
  } catch {}
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined
}

function asRecipients(value: unknown): readonly string[] | undefined {
  if (typeof value === 'string' && value !== '') {
    return [value]
  }
  if (Array.isArray(value)) {
    const items = value.filter(
      (item): item is string => typeof item === 'string'
    )
    return items.length > 0 ? items : undefined
  }
}
