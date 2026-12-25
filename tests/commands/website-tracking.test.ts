import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../helpers/msw-server'
import { runCli } from '../helpers/run-cli'

const RUNS = 'https://brew.new/api/v1/website-tracking/runs'

type Seen = {
  readonly method: string
  readonly path: string
  readonly query: Record<string, string>
  readonly body: unknown
  readonly key: string | null
}

function record(response: Record<string, unknown> = { ok: true }): Seen[] {
  const seen: Seen[] = []
  const handler = async ({ request }: { request: Request }) => {
    const url = new URL(request.url)
    const text = await request.text()
    seen.push({
      method: request.method,
      path: url.pathname.replace('/api/v1/website-tracking/runs', ''),
      query: Object.fromEntries(url.searchParams),
      body: text === '' ? undefined : JSON.parse(text),
      key: request.headers.get('idempotency-key'),
    })
    return HttpResponse.json(response)
  }
  server.use(http.all(RUNS, handler), http.all(`${RUNS}/*`, handler))
  return seen
}

function run(argv: readonly string[]) {
  return runCli(['website-tracking', ...argv, '--json'], {
    env: {
      BREW_CLI_CONFIG_DIR: mkdtempSync(join(tmpdir(), 'brew-tracking-')),
      BREW_API_KEY: 'brew_abcdefghijklmnopqrstuvwxyz012345',
      BREW_BRAND_ID: 'brand_1',
    },
  })
}

describe('website-tracking commands', () => {
  it.each([
    {
      argv: [
        'list',
        '--preset',
        'signup',
        '--outcome',
        'failed',
        '--collection-state',
        'active',
        '--domain',
        'example.com',
        '--limit',
        '5',
        '--cursor',
        'c1',
      ],
      path: '',
      query: {
        preset: 'signup',
        outcome: 'failed',
        collectionState: 'active',
        domain: 'example.com',
        limit: '5',
        cursor: 'c1',
      },
    },
    {
      argv: ['get', 'run/1', '--include', 'artifacts,emails'],
      path: '/run%2F1',
      query: { include: 'artifacts,emails' },
    },
    {
      argv: [
        'artifacts',
        'run/1',
        '--stage',
        'pricing',
        '--kind',
        'screenshot',
        '--limit',
        '5',
        '--cursor',
        'c2',
      ],
      path: '/run%2F1/artifacts',
      query: { stage: 'pricing', kind: 'screenshot', limit: '5', cursor: 'c2' },
    },
    {
      argv: ['insights', 'run/1', '--snapshot-version', '2'],
      path: '/run%2F1/insights',
      query: { version: '2' },
    },
    {
      argv: [
        'emails',
        'run/1',
        '--stage',
        'sequence',
        '--limit',
        '5',
        '--cursor',
        'c3',
      ],
      path: '/run%2F1/emails',
      query: { stage: 'sequence', limit: '5', cursor: 'c3' },
    },
  ])('reads $argv.0 with its filters', async ({ argv, path, query }) => {
    const seen = record({ runs: [], nextCursor: 'next', isDone: false })
    const result = await run(argv)
    expect(result.code).toBe(0)
    expect(result.json).toEqual({
      runs: [],
      nextCursor: 'next',
      isDone: false,
    })
    expect(seen).toEqual([
      { method: 'GET', path, query, body: undefined, key: null },
    ])
  })

  it.each([
    ['list', [], 'runs'],
    ['artifacts', ['run_1'], 'artifacts'],
    ['emails', ['run_1'], 'emails'],
  ] as const)('walks every page of %s with --all', async (verb, args, key) => {
    const cursors: (string | null)[] = []
    const handler = ({ request }: { request: Request }) => {
      const cursor = new URL(request.url).searchParams.get('cursor')
      cursors.push(cursor)
      return HttpResponse.json(
        cursor === null
          ? { [key]: [{ id: 1 }], nextCursor: 'c2', isDone: false }
          : { [key]: [{ id: 2 }], nextCursor: null, isDone: true }
      )
    }
    server.use(http.get(RUNS, handler), http.get(`${RUNS}/*`, handler))
    const result = await run([verb, ...args, '--all'])
    expect(result.code).toBe(0)
    expect(cursors).toEqual([null, 'c2'])
    expect(result.json).toEqual({
      [key]: [{ id: 1 }, { id: 2 }],
      nextCursor: null,
      isDone: true,
    })
  })

  it('stops --all when the API marks the page done', async () => {
    const seen = record({ runs: [{ id: 1 }], nextCursor: 'c2', isDone: true })
    const result = await run(['list', '--all'])
    expect(result.code).toBe(0)
    expect(seen).toHaveLength(1)
  })

  it('creates a run from flags merged over --input', async () => {
    const seen = record()
    const result = await run([
      'create',
      '--url',
      'https://example.com',
      '--preset',
      'signup',
      '--input',
      '{"preset":"newsletter","submissionKey":"sub_1"}',
      '--idempotency-key',
      'create-1',
    ])
    expect(result.code).toBe(0)
    expect(seen).toEqual([
      {
        method: 'POST',
        path: '',
        query: {},
        body: {
          url: 'https://example.com',
          preset: 'signup',
          submissionKey: 'sub_1',
        },
        key: 'create-1',
      },
    ])
  })

  it.each([
    ['retry', '/run_1/retry'],
    ['refresh-insights', '/run_1/insights/refresh'],
  ])('sends %s with its idempotency key and no body', async (verb, path) => {
    const seen = record()
    const result = await run([verb, 'run_1', '--idempotency-key', 'key-1'])
    expect(result.code).toBe(0)
    expect(seen).toEqual([
      { method: 'POST', path, query: {}, body: undefined, key: 'key-1' },
    ])
  })

  it('asks before cancelling a run', async () => {
    const seen = record()
    const gated = await run(['cancel', 'run_1'])
    expect(gated.code).toBe(4)
    expect(seen).toEqual([])
    const confirmed = await run(['cancel', 'run_1', '--yes'])
    expect(confirmed.code).toBe(0)
    expect(seen).toMatchObject([{ method: 'POST', path: '/run_1/cancel' }])
  })

  it.each(['active', 'paused'])(
    'sets collection to %s without asking',
    async (state) => {
      const seen = record()
      const result = await run([
        'set-collection',
        'run_1',
        '--collection-state',
        state,
      ])
      expect(result.code).toBe(0)
      expect(seen).toMatchObject([
        {
          method: 'POST',
          path: '/run_1/collection',
          body: { collectionState: state },
        },
      ])
    }
  )

  it('asks before ending collection for good', async () => {
    const seen = record()
    const argv = ['set-collection', 'run_1', '--collection-state', 'ended']
    expect((await run(argv)).code).toBe(4)
    expect(seen).toEqual([])
    expect((await run([...argv, '--yes'])).code).toBe(0)
    expect(seen).toMatchObject([{ body: { collectionState: 'ended' } }])
  })

  it('refuses set-collection without a known state', async () => {
    const seen = record()
    expect((await run(['set-collection', 'run_1'])).code).toBe(2)
    const unknown = await run([
      'set-collection',
      'run_1',
      '--collection-state',
      'done',
    ])
    expect(unknown.code).toBe(2)
    expect(seen).toEqual([])
  })
})
