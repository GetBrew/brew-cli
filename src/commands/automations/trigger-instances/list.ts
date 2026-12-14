import type { ListTriggerInstancesInput } from '@brew.new/sdk'
import { type CommandOutcome, defineCommand } from '../../../lib/define-command'
import {
  asSdkInput,
  flagInt,
  flagString,
  INPUT_FLAG,
  mergeInput,
  readJsonFlag,
} from '../../../lib/input'
import { renderTable } from '../../../lib/output'
import {
  ALL_FLAG,
  CURSOR_FLAG,
  collectAll,
  LIMIT_FLAG,
} from '../../../lib/paginate'
import type { CliContext } from '../../../lib/types'

export const automationsTriggerInstancesListCommand = defineCommand({
  path: ['automations', 'trigger-instances', 'list'],
  summary:
    'List fired-trigger instances (the inbound-fire audit log); each row carries a lifecycle `state`',
  sdkMethod: 'automations.triggerInstances.list',
  route: { method: 'GET', path: '/v1/automations/trigger-instances' },
  commandClass: 'read',
  flags: [
    {
      flag: '--trigger <triggerEventId>',
      summary: 'Filter by trigger event',
    },
    LIMIT_FLAG,
    CURSOR_FLAG,
    ALL_FLAG,
    INPUT_FLAG,
  ],
  examples: [
    'brew-cli automations trigger-instances list --trigger "$TRIGGER_EVENT_ID"',
    'brew-cli automations trigger-instances list --all --json',
  ],
  run: async ({ ctx, flags }) => {
    const base = await readJsonFlag(ctx, flags.input, '--input')
    const input = mergeInput(base, {
      triggerEventId: flagString(flags.trigger),
      limit: flagInt(flags.limit, '--limit'),
      cursor: flagString(flags.cursor),
    })
    return await listTriggerInstances(ctx, input, flags.all === true)
  },
})

export async function listTriggerInstances(
  ctx: CliContext,
  input: Record<string, unknown>,
  followCursor: boolean
): Promise<CommandOutcome> {
  const triggerInstances = ctx.client().automations.triggerInstances
  if (followCursor) {
    const rows = await collectAll(
      ctx,
      (cursor) =>
        triggerInstances.list(
          asSdkInput<ListTriggerInstancesInput>({
            ...input,
            ...(cursor === undefined ? {} : { cursor }),
          })
        ),
      { cursor: flagString(input.cursor) }
    )
    return {
      data: { data: rows, pagination: { cursor: null, hasMore: false } },
      human: () => renderInstances(rows),
    }
  }
  const result = await triggerInstances.list(
    asSdkInput<ListTriggerInstancesInput>(input)
  )
  return { data: result, human: () => renderInstances(result.data) }
}

export function renderInstances(rows: ReadonlyArray<unknown>): string {
  if (rows.length === 0) {
    return 'No trigger instances found.'
  }
  return renderTable(rows as ReadonlyArray<Record<string, unknown>>, [
    { key: 'triggerInstanceId', header: 'INSTANCE' },
    { key: 'source', header: 'SOURCE' },
    { key: 'state', header: 'STATE' },
    { key: 'receivedAt', header: 'RECEIVED' },
  ])
}
