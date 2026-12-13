import { readFileSync } from 'node:fs'
import type { ContactsFilter } from '@brew.new/sdk'
import { CliUsageError } from './errors'
import { assertKnownInputKeys } from './input-keys'
import type { CliContext } from './types'
import { decodeUtf8Text, type TextKind } from './utf8'

export function asSdkInput<T>(value: unknown): T {
  return value as T
}

export async function readJsonFlag(
  ctx: CliContext,
  value: unknown,
  flagName: string
): Promise<unknown> {
  if (typeof value !== 'string') {
    return
  }
  const raw = value === '-' ? await ctx.io.readStdin(ctx.signal) : value
  let parsed: unknown
  try {
    parsed = JSON.parse(raw) as unknown
  } catch {
    throw new CliUsageError(
      `${flagName} must be valid JSON (or - to read stdin)`
    )
  }
  if (flagName === '--input') {
    assertKnownInputKeys(ctx.traits, parsed)
  }
  return parsed
}

export async function readTextFlag(
  ctx: CliContext,
  value: unknown,
  flagName: string,
  kind?: TextKind
): Promise<string | undefined> {
  if (typeof value !== 'string') {
    return
  }
  if (value === '-') {
    return await ctx.io.readStdin(ctx.signal, kind)
  }
  let bytes: Buffer
  try {
    bytes = readFileSync(value)
  } catch {
    throw new CliUsageError(`${flagName}: cannot read file "${value}"`)
  }
  return decodeUtf8Text(bytes, { flag: flagName, path: value }, { kind })
}

export function parseKeyValues(
  value: unknown,
  flagName: string
): Record<string, string> | undefined {
  const items = toStringArray(value)
  if (items === undefined) {
    return
  }
  const record: Record<string, string> = {}
  for (const item of items) {
    const separator = item.indexOf('=')
    if (separator <= 0) {
      throw new CliUsageError(
        `${flagName}: expected key=value, received "${item}"`
      )
    }
    record[item.slice(0, separator)] = item.slice(separator + 1)
  }
  return record
}

const UNARY_FILTERS = new Set([
  'is_empty',
  'is_not_empty',
  'is_true',
  'is_false',
  'exists',
  'not_exists',
])

export const CONTACT_FILTER_FLAGS = [
  {
    flag: '--filter <filters...>',
    summary:
      'Repeat field:operator:value. Omit the value for unary operators (e.g. firstName:is_empty)',
  },
  { flag: '--logic <logic>', summary: 'Filter combinator: and | or | none' },
] as const

export function parseFilterFlags(
  value: unknown
): ReadonlyArray<ContactsFilter> | undefined {
  const items = toStringArray(value)
  if (items === undefined) {
    return
  }
  return items.map((item) => {
    const [field, operator, ...rest] = item.split(':')
    const operand = rest.join(':')
    if (
      !field?.trim() ||
      !operator?.trim() ||
      (!UNARY_FILTERS.has(operator) && !operand.trim())
    ) {
      throw new CliUsageError(
        `--filter: expected field:operator:value (omit the value only for unary operators), received "${item}"`
      )
    }
    return {
      field,
      operator,
      value: operand,
    }
  })
}

export function mergeInput(
  base: unknown,
  overrides: Readonly<Record<string, unknown>>
): Record<string, unknown> {
  if (
    base !== undefined &&
    (base === null || typeof base !== 'object' || Array.isArray(base))
  ) {
    throw new CliUsageError('--input must be a JSON object')
  }
  const merged: Record<string, unknown> = {
    ...((base as Record<string, unknown> | undefined) ?? {}),
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) {
      merged[key] = value
    }
  }
  return merged
}

export function flagString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

export function flagNonEmptyString(
  value: unknown,
  flagName: string
): string | undefined {
  const parsed = flagString(value)
  if (parsed === '') {
    throw new CliUsageError(`${flagName} must not be empty.`)
  }
  return parsed
}

export function isInputEnvelope<T extends object>(
  input: Readonly<Record<string, unknown>>,
  requiredKey: keyof T & string,
  allowedKeys: Readonly<Record<keyof T, true>>
): boolean {
  return (
    Object.hasOwn(input, requiredKey) &&
    Object.keys(input).every((key) => Object.hasOwn(allowedKeys, key))
  )
}

export function flagInt(value: unknown, flagName: string): number | undefined {
  if (value === undefined) {
    return
  }
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new CliUsageError(`${flagName} must be a positive integer`)
  }
  return parsed
}

export function toStringArray(value: unknown): readonly string[] | undefined {
  if (Array.isArray(value)) {
    const items = value.filter(
      (item): item is string => typeof item === 'string'
    )
    return items.length > 0 ? items : undefined
  }
  return typeof value === 'string' ? [value] : undefined
}

export function requestOptions(
  flags: Readonly<Record<string, unknown>>
): { idempotencyKey: string } | undefined {
  if (flags.idempotencyKey === undefined) return undefined
  const raw = flagString(flags.idempotencyKey)
  let key: string | undefined
  try {
    key =
      raw === undefined
        ? undefined
        : new Headers({ 'Idempotency-Key': raw }).get('Idempotency-Key')?.trim()
  } catch {
    throw new CliUsageError(
      '--idempotency-key must be a valid HTTP header value.'
    )
  }
  if (!key || key.length > 100) {
    throw new CliUsageError(
      '--idempotency-key must contain 1–100 characters after trimming.'
    )
  }
  return { idempotencyKey: key }
}

export const IDEMPOTENCY_FLAG = {
  flag: '--idempotency-key <key>',
  summary: 'Idempotency-Key for safe retries (auto-generated otherwise)',
} as const

export const NON_REPLAYING_IDEMPOTENCY_FLAG = {
  flag: '--idempotency-key <key>',
  summary:
    'Accepted for compatibility only: this route never replays, so a retry runs again',
} as const

export const INPUT_FLAG = {
  flag: '--input <json>',
  summary: 'Full JSON request body, or - to read stdin (flags override it)',
} as const
