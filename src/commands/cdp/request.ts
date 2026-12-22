import type { CommandInvocation, HttpMethod } from '../../lib/define-command'
import { CliUsageError } from '../../lib/errors'
import {
  asSdkInput,
  flagInt,
  flagString,
  mergeInput,
  readJsonFlag,
  requestOptions,
} from '../../lib/input'
import { rawRequest } from '../../lib/raw-request'

export type CdpInputOptions = {
  readonly stringKeys?: readonly string[]
  readonly intKeys?: readonly {
    readonly key: string
    readonly flag: string
  }[]
  readonly nonNegativeIntKeys?: readonly {
    readonly key: string
    readonly flag: string
  }[]
  readonly boolKeys?: readonly string[]
}

function flagNonNegativeInt(
  value: unknown,
  flagName: string
): number | undefined {
  if (value === undefined) {
    return
  }
  const text = typeof value === 'string' ? value.trim() : String(value)
  if (text === '') {
    throw new CliUsageError(`${flagName} must be a non-negative integer`)
  }
  const parsed = Number(text)
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new CliUsageError(`${flagName} must be a non-negative integer`)
  }
  return parsed
}

export function resolveRoutePath(
  template: string,
  args: Readonly<Record<string, string>>
): string {
  return template.replace(/\{(\w+)\}/g, (_match: string, key: string) =>
    encodeURIComponent(args[key] ?? '')
  )
}

export async function prepareCdpJsonInput(
  { ctx, flags }: CommandInvocation,
  options: CdpInputOptions = {}
): Promise<Readonly<Record<string, unknown>>> {
  requestOptions(flags)
  const overrides: Record<string, unknown> = {}
  for (const key of options.stringKeys ?? []) {
    const value = flagString(flags[key])
    if (value !== undefined) {
      overrides[key] = value
    }
  }
  for (const entry of options.intKeys ?? []) {
    const value = flagInt(flags[entry.key], entry.flag)
    if (value !== undefined) {
      overrides[entry.key] = value
    }
  }
  for (const entry of options.nonNegativeIntKeys ?? []) {
    const value = flagNonNegativeInt(flags[entry.key], entry.flag)
    if (value !== undefined) {
      overrides[entry.key] = value
    }
  }
  for (const key of options.boolKeys ?? []) {
    if (flags[key] === true) {
      overrides[key] = true
    }
  }
  return mergeInput(await readJsonFlag(ctx, flags.input, '--input'), overrides)
}

export function cdpJsonRunner<Output, Input>(config: {
  readonly route: {
    readonly method: HttpMethod
    readonly path: string
  }
  readonly inputOptions?: CdpInputOptions
  readonly idempotency?: 'none'
}) {
  return async (invocation: CommandInvocation) => {
    const { ctx, args, flags } = invocation
    const input =
      invocation.input ??
      (await prepareCdpJsonInput(invocation, config.inputOptions))
    const data = await rawRequest<Output>(ctx, {
      method: config.route.method,
      path: resolveRoutePath(config.route.path, args),
      body: asSdkInput<Input>(input),
      ...(config.idempotency ? { idempotency: config.idempotency } : {}),
      ...requestOptions(flags),
    })
    return { data }
  }
}

export function requireFlagString(
  flags: Readonly<Record<string, unknown>>,
  key: string,
  flagName: string
): string {
  const value = flagString(flags[key])
  if (value === undefined || value.trim() === '') {
    throw new CliUsageError(`${flagName} is required.`)
  }
  return value
}
