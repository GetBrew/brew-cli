import { resolveAuth } from '../lib/client'
import { defineCommand } from '../lib/define-command'
import { CliUsageError } from '../lib/errors'
import { longRunningTimeoutMs } from '../lib/long-running'
import {
  buildRawHeaders,
  DEFAULT_ATTEMPT_TIMEOUT_MS,
  rawFetch,
  responseToApiError,
  tryParseJson,
} from '../lib/raw-request'
import type { CliContext } from '../lib/types'

const METHODS = ['GET', 'POST', 'PATCH', 'DELETE'] as const

type ApiMethod = (typeof METHODS)[number]

const ANONYMOUS_PATHS = ['/v1/health', '/v1/help', '/v1/llms.txt'] as const

export const apiCommand = defineCommand({
  path: ['api'],
  summary: 'Raw authenticated request against the Brew public API',
  sdkMethod: null,
  commandClass: 'destructive',
  args: [
    {
      name: 'method',
      summary: 'GET | POST | PATCH | DELETE',
      isRequired: true,
    },
    {
      name: 'path',
      summary: 'API path, e.g. /v1/contacts/search',
      isRequired: true,
    },
  ],
  flags: [
    { flag: '--data <json>', summary: 'JSON request body, or - to read stdin' },
    {
      flag: '--header <headers...>',
      summary: 'Extra header(s) as "Name: value"',
    },
    {
      flag: '--idempotency-key <key>',
      summary:
        'Idempotency-Key header for safe POST retries (a POST gets one generated otherwise)',
    },
  ],
  examples: [
    'brew-cli api GET /v1/fields',
    `brew-cli api POST /v1/contacts/search --data '{"limit":5}' --yes`,
    'brew-cli api GET /v1/llms.txt',
  ],
  prepareInput: async ({ ctx, args, flags }) => {
    const method = parseMethod(args.method)
    const path = parsePath(args.path)
    const data = await readBody(ctx, flags.data)
    if (method === 'GET' && data !== undefined) {
      throw new CliUsageError('GET requests cannot carry --data.')
    }
    applyHeaderFlags(new Headers(), flags.header)
    return { method, path, data }
  },
  confirmSummary: ({ input, flags }) => {
    const method = input?.method
    if (method === 'GET') {
      return
    }
    const stdinHint =
      flags.data === '-'
        ? ' Re-pipe the same JSON to --data - when running the confirmation command.'
        : ''
    return `Send a raw ${method} request to ${input?.path ?? ''}. The CLI cannot assess what this mutates.${stdinHint}`
  },
  run: async ({ ctx, flags, input }) => {
    const method = parseMethod(
      typeof input?.method === 'string' ? input.method : undefined
    )
    const path = parsePath(
      typeof input?.path === 'string' ? input.path : undefined
    )
    const barePath = path.split('?')[0] ?? path
    const auth = resolveAuth({
      globals: ctx.globals,
      env: ctx.io.env,
      allowAnonymous: (ANONYMOUS_PATHS as readonly string[]).includes(barePath),
    })
    const body = typeof input?.data === 'string' ? input.data : undefined
    const headers = buildRawHeaders({
      auth,
      path,
      hasJsonBody: body !== undefined,
      idempotencyKey:
        typeof flags.idempotencyKey === 'string' && flags.idempotencyKey !== ''
          ? flags.idempotencyKey
          : method === 'POST'
            ? crypto.randomUUID()
            : undefined,
    })
    applyHeaderFlags(headers, flags.header)
    const { response, text } = await rawFetch(ctx, {
      method,
      url: `${auth.apiUrl}${path}`,
      headers,
      ...(body === undefined ? {} : { body }),
      timeoutMs:
        ctx.budget.attemptMs ??
        longRunningTimeoutMs({ method, path: barePath }) ??
        DEFAULT_ATTEMPT_TIMEOUT_MS,
    })
    const parsed = tryParseJson(text)
    if (!response.ok) {
      throw responseToApiError(response, parsed)
    }
    if (parsed !== undefined) {
      return { data: parsed }
    }
    return { data: text, human: text }
  },
})

function parseMethod(value: string | undefined): ApiMethod {
  const method = (value ?? '').toUpperCase()
  if ((METHODS as readonly string[]).includes(method)) {
    return method as ApiMethod
  }
  throw new CliUsageError(
    `Unsupported method "${value ?? ''}". Expected one of: ${METHODS.join(', ')}`
  )
}

function parsePath(value: string | undefined): string {
  if (value === undefined || !value.startsWith('/')) {
    throw new CliUsageError('Path must start with "/", e.g. /v1/fields')
  }
  return value
}

async function readBody(
  ctx: Pick<CliContext, 'io' | 'signal'>,
  data: unknown
): Promise<string | undefined> {
  if (typeof data !== 'string') {
    return
  }
  const raw = data === '-' ? await ctx.io.readStdin(ctx.signal) : data
  try {
    JSON.parse(raw)
  } catch {
    throw new CliUsageError('--data must be valid JSON (or - to read stdin)')
  }
  return raw
}

function readHeaderFlags(value: unknown): readonly string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string')
  }
  return typeof value === 'string' ? [value] : []
}

function applyHeaderFlags(headers: Headers, value: unknown): void {
  for (const header of readHeaderFlags(value)) {
    const separator = header.indexOf(':')
    if (separator === -1) {
      throw new CliUsageError(
        `Invalid --header (expected "Name: value"): ${header}`
      )
    }
    headers.set(
      header.slice(0, separator).trim(),
      header.slice(separator + 1).trim()
    )
  }
}
