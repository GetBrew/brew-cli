import type { FireTriggerInput } from '@brew.new/sdk'
import { defineCommand } from '../../../lib/define-command'
import { CliUsageError } from '../../../lib/errors'
import {
  asSdkInput,
  IDEMPOTENCY_FLAG,
  INPUT_FLAG,
  readJsonFlag,
  requestOptions,
} from '../../../lib/input'

export const automationsTriggersFireCommand = defineCommand({
  path: ['automations', 'triggers', 'fire'],
  summary: 'Fire a trigger event with a payload (starts LIVE runs)',
  sdkMethod: 'automations.triggers.fire',
  route: {
    method: 'POST',
    path: '/v1/automations/triggers/{triggerEventId}/fire',
  },
  commandClass: 'destructive',
  inputKeys: 'unchecked',
  args: [
    {
      name: 'triggerEventId',
      summary: 'Exact triggerEventId returned by triggers create or list',
      isRequired: true,
    },
  ],
  flags: [INPUT_FLAG, IDEMPOTENCY_FLAG],
  examples: [
    `brew-cli automations triggers fire "$TRIGGER_EVENT_ID" --input '{"payload":{"email":"jane@example.com"}}' --yes`,
  ],
  confirmSummary: ({ args }) =>
    `Fire trigger ${args.triggerEventId ?? ''} — starts REAL runs on every published automation listening to it.`,
  prepareInput: async ({ ctx, flags }) => {
    const base = await readJsonFlag(ctx, flags.input, '--input')
    if (base === undefined) {
      throw new CliUsageError('--input is required — the trigger payload JSON.')
    }
    const body =
      typeof base === 'object' && base !== null && 'payload' in base
        ? (base as Record<string, unknown>)
        : { payload: base }
    return body
  },
  run: async ({ ctx, args, flags, input }) => {
    const result = await ctx.client().automations.triggers.fire(
      asSdkInput<FireTriggerInput>({
        ...input,
        triggerEventId: args.triggerEventId ?? '',
      }),
      requestOptions(flags)
    )
    return { data: result }
  },
})
