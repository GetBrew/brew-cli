import type { CommandInvocation } from '../../lib/define-command'
import { CliUsageError } from '../../lib/errors'
import { asSdkInput, mergeInput, readJsonFlag } from '../../lib/input'

export const USER_ID_FLAG = {
  flag: '--user-id <id>',
  summary: 'User ID from your application',
} as const
export const ANONYMOUS_ID_FLAG = {
  flag: '--anonymous-id <id>',
  summary: 'Anonymous browser ID',
} as const
export const SESSION_ID_FLAG = {
  flag: '--session-id <id>',
  summary: 'Browser session ID',
} as const

type Body = Readonly<Record<string, unknown>>

function supplied(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0
}

export function requiredFields(...fields: string[]) {
  return (body: Body) => {
    for (const field of fields) {
      if (!supplied(body[field])) {
        const flag = field.replace(
          /[A-Z]/g,
          (letter) => `-${letter.toLowerCase()}`
        )
        throw new CliUsageError(`Supply --${flag} or ${field} in --input.`)
      }
    }
  }
}

export function validateEvent(body: Body, index?: number) {
  if (!supplied(body.event)) {
    throw new CliUsageError(
      index === undefined
        ? 'Supply --event or event in --input.'
        : `events[${index}] requires an event name.`
    )
  }
  if (!supplied(body.userId) && !supplied(body.anonymousId)) {
    throw new CliUsageError(
      index === undefined
        ? 'Supply --user-id or --anonymous-id, or set userId or anonymousId in --input.'
        : `events[${index}] requires userId or anonymousId.`
    )
  }
}

export function validateBatch({ events }: Body) {
  if (!Array.isArray(events) || events.length === 0 || events.length > 100) {
    throw new CliUsageError(
      'Supply 1 to 100 events in the events array of --input.'
    )
  }
  for (const [index, event] of events.entries()) {
    if (!event || typeof event !== 'object' || Array.isArray(event)) {
      throw new CliUsageError(`events[${index}] must be a JSON object.`)
    }
    validateEvent(event, index)
  }
}

export async function productEventInput<Input>(
  { ctx, flags }: CommandInvocation,
  keys: readonly (keyof Input & string)[],
  validate: (body: Body) => void
): Promise<Input> {
  const body = mergeInput(
    await readJsonFlag(ctx, flags.input, '--input'),
    Object.fromEntries(keys.map((key) => [key, flags[key]]))
  )
  validate(body)
  return asSdkInput<Input>(body)
}
