import type { BrewClient } from '../../lib/client'
import type { CommandInvocation } from '../../lib/define-command'
import { CliUsageError } from '../../lib/errors'
import {
  flagInt,
  flagString,
  mergeInput,
  readJsonFlag,
  requestOptions,
} from '../../lib/input'

export const WEBHOOK_ENDPOINT_FLAGS = [
  { flag: '--endpoint <url>', summary: 'Public HTTPS endpoint URL' },
  {
    flag: '--events <types>',
    summary: 'Comma-separated event types, e.g. email.delivered,email.bounced',
  },
  { flag: '--description <text>', summary: 'Endpoint description' },
] as const

export async function prepareWebhookInput({ ctx, flags }: CommandInvocation) {
  requestOptions(flags)
  const overrides: Record<string, unknown> = Object.fromEntries(
    ['endpoint', 'description', 'status', 'type'].flatMap((key) =>
      typeof flags[key] === 'string' ? [[key, flags[key]]] : []
    )
  )
  if (typeof flags.events === 'string') {
    overrides.events = flags.events
      .split(',')
      .map((type) => type.trim())
      .filter(Boolean)
  }
  const input = mergeInput(
    await readJsonFlag(ctx, flags.input, '--input'),
    overrides
  )
  if (
    Object.keys(input).some(
      (key) => key === 'webhookId' || key === 'eventId' || key === 'brandId'
    )
  ) {
    throw new CliUsageError(
      'Resource identities belong in positional arguments; use --brand for brand selection.'
    )
  }
  return input
}

export function webhookRunner(
  call: (request: {
    readonly client: BrewClient
    readonly args: CommandInvocation['args']
    readonly input: Readonly<Record<string, unknown>>
    readonly page: {
      readonly limit: number | undefined
      readonly cursor: string | undefined
    }
    readonly options: ReturnType<typeof requestOptions>
  }) => Promise<unknown>
) {
  return async (invocation: CommandInvocation) => {
    const { ctx, args, flags } = invocation
    const input = invocation.input ?? (await prepareWebhookInput(invocation))
    const data = await call({
      client: ctx.client(),
      args,
      input,
      page: {
        limit: flagInt(flags.limit, '--limit'),
        cursor: flagString(flags.cursor),
      },
      options: requestOptions(flags),
    })
    return { data }
  }
}
