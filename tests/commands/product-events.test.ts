import { HttpResponse, http } from 'msw'
import { expect, it } from 'vitest'
import { server } from '../helpers/msw-server'
import { runCli } from '../helpers/run-cli'

const event = {
  event: 'Trial Started',
  userId: 'user_1',
  properties: { plan: 'Pro' },
}
const person = { userId: 'user_1', traits: { plan: 'Pro' } }
const identity = {
  clientId: 'brew_client_0123456789abcdef0123456789abcdef',
  anonymousId: 'anon_1',
  sessionId: 's_1',
  userId: 'user_1',
}
const receipt = {
  accepted: 1,
  duplicates: 0,
  rejected: 0,
  results: [{ index: 0, status: 'accepted' }],
}
const common = [
  '--user-id',
  identity.userId,
  '--anonymous-id',
  identity.anonymousId,
]
const session = [...common, '--session-id', identity.sessionId]
const occurredAt = '2026-12-10T14:05:06+01:00'

it.each([
  { command: 'track', suffix: '', body: event },
  { command: 'batch', suffix: '/batch', body: { events: [event] } },
  { command: 'identify', suffix: '/identify', body: person },
  { command: 'identity-token', suffix: '/identity-token', body: identity },
  {
    command: 'track',
    suffix: '',
    flags: [
      ...session,
      '--event',
      event.event,
      '--event-id',
      'trial_1',
      '--occurred-at',
      occurredAt,
      '--input',
      JSON.stringify({ userId: 'previous', properties: event.properties }),
    ],
    body: {
      ...event,
      eventId: 'trial_1',
      occurredAt,
      anonymousId: identity.anonymousId,
      sessionId: identity.sessionId,
    },
  },
  {
    command: 'identify',
    suffix: '/identify',
    flags: [...common, '--email', 'member@example.com'],
    body: {
      userId: identity.userId,
      anonymousId: identity.anonymousId,
      email: 'member@example.com',
    },
  },
  {
    command: 'identity-token',
    suffix: '/identity-token',
    flags: [...session, '--client-id', identity.clientId],
    body: identity,
  },
])(
  'submits $command with the correct brand and retry policy (#$#)',
  async ({ command, suffix, body, flags }) => {
    const requests: unknown[] = []
    const isToken = command === 'identity-token'
    const response = isToken
      ? { token: 'token_test', expiresAt: '2026-11-23T03:01:00Z' }
      : receipt
    server.use(
      http.post(
        `https://brew.new/api/v1/product-events${suffix}`,
        async ({ request }) => {
          requests.push({
            auth: request.headers.get('Authorization'),
            brand: request.headers.get('X-Brand-Id'),
            key: request.headers.get('Idempotency-Key'),
            body: await request.json(),
          })
          return HttpResponse.json(response)
        }
      )
    )
    const result = await runCli(
      [
        'product-events',
        command,
        ...(flags ?? ['--input', '-']),
        '--json',
        ...(isToken ? [] : ['--idempotency-key', 'my-event-01']),
      ],
      {
        env: {
          BREW_API_KEY: 'brew_abcdefghijklmnopqrstuvwxyz012345',
          BREW_BRAND_ID: 'brand_1',
        },
        stdin: JSON.stringify(body),
      }
    )
    expect(result.code).toBe(0)
    expect(result.json).toEqual(response)
    expect(requests).toEqual([
      {
        auth: 'Bearer brew_abcdefghijklmnopqrstuvwxyz012345',
        brand: 'brand_1',
        key: isToken ? null : 'my-event-01',
        body,
      },
    ])
  }
)

const apiKey = 'brew_abcdefghijklmnopqrstuvwxyz012345'

it.each([
  { args: ['track', '--event', 'trial_started'], missing: '--user-id' },
  { args: ['track', '--user-id', 'user_1'], missing: '--event' },
  {
    args: ['track', '--anonymous-id', ' ', '--event', 'trial_started'],
    missing: '--anonymous-id',
  },
  { args: ['identify', '--email', 'member@example.com'], missing: '--user-id' },
  {
    args: ['identity-token', ...common, '--client-id', identity.clientId],
    missing: '--session-id',
  },
  { args: ['batch', '--input', '{"events":[]}'], missing: '1 to 100' },
  {
    args: [
      'batch',
      '--input',
      JSON.stringify({ events: Array(101).fill(event) }),
    ],
    missing: '1 to 100',
  },
  {
    args: [
      'batch',
      '--input',
      JSON.stringify({ events: [event, { event: 'trial_started' }] }),
    ],
    missing: 'events[1]',
  },
])(
  'reports missing $missing locally for product event input (#$#)',
  async ({ args, missing }) => {
    let attempts = 0
    server.use(
      http.post('https://brew.new/api/v1/product-events*', () => {
        attempts++
        return HttpResponse.json(receipt)
      })
    )
    const result = await runCli(['product-events', ...args, '--json'], {
      env: { BREW_API_KEY: apiKey },
    })
    expect(result.code).toBe(2)
    expect(result.stderr).toContain(missing)
    expect(attempts).toBe(0)
  }
)

it('sends the documented anonymous tracking example and preserves a rejected receipt', async () => {
  const rejected = {
    accepted: 0,
    duplicates: 0,
    rejected: 1,
    results: [{ index: 0, status: 'rejected', code: 'invalid_event' }],
  }
  const requests: unknown[] = []
  server.use(
    http.post('https://brew.new/api/v1/product-events', async ({ request }) => {
      requests.push({
        body: await request.json(),
        retryKey: request.headers.get('Idempotency-Key'),
      })
      return HttpResponse.json(rejected)
    })
  )
  const result = await runCli(
    [
      'product-events',
      'track',
      '--event',
      'trial_started',
      '--event-id',
      'trial_123',
      '--anonymous-id',
      'visitor_42',
      '--json',
    ],
    { env: { BREW_API_KEY: apiKey } }
  )
  expect(result.json).toEqual(rejected)
  expect(requests).toEqual([
    {
      body: {
        event: 'trial_started',
        eventId: 'trial_123',
        anonymousId: 'visitor_42',
      },
      retryKey: expect.any(String),
    },
  ])
})

it('retries a transient event failure with the same generated key and payload', async () => {
  const requests: { key: string | null; body: unknown }[] = []
  server.use(
    http.post('https://brew.new/api/v1/product-events', async ({ request }) => {
      requests.push({
        key: request.headers.get('Idempotency-Key'),
        body: await request.json(),
      })
      return requests.length === 1
        ? HttpResponse.json({ error: 'Unavailable' }, { status: 503 })
        : HttpResponse.json(receipt)
    })
  )
  const result = await runCli(
    ['product-events', 'track', '--input', '-', '--max-retries', '1', '--json'],
    { env: { BREW_API_KEY: apiKey }, stdin: JSON.stringify(event) }
  )
  expect(result.code).toBe(0)
  expect(result.json).toEqual(receipt)
  expect(requests).toHaveLength(2)
  expect(requests[0]).toEqual({ key: expect.any(String), body: event })
  expect(requests[1]).toEqual(requests[0])
})

it('does not replay token issuance even when retries are enabled globally', async () => {
  const keys: (string | null)[] = []
  server.use(
    http.post(
      'https://brew.new/api/v1/product-events/identity-token',
      ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'))
        return HttpResponse.json({ error: 'Unavailable' }, { status: 503 })
      }
    )
  )
  const result = await runCli(
    [
      'product-events',
      'identity-token',
      '--input',
      '-',
      '--max-retries',
      '2',
      '--json',
    ],
    { env: { BREW_API_KEY: apiKey }, stdin: JSON.stringify(identity) }
  )
  expect(result.code).toBe(1)
  expect(keys).toEqual([null])
})
