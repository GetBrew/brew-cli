import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { analyticsEventCountsCommand } from '../../src/commands/analytics/event-counts'
import { domainsUnsubscribesAddCommand } from '../../src/commands/domains/unsubscribes/add'
import { domainsUnsubscribesExportCommand } from '../../src/commands/domains/unsubscribes/export'
import { domainsUnsubscribesImportCommand } from '../../src/commands/domains/unsubscribes/import'
import { domainsUnsubscribesListCommand } from '../../src/commands/domains/unsubscribes/list'
import { domainsUnsubscribesRemoveCommand } from '../../src/commands/domains/unsubscribes/remove'
import { server } from '../helpers/msw-server'
import { runCli } from '../helpers/run-cli'

const KEY = 'brew_abcdefghijklmnopqrstuvwxyz012345'
const API = 'https://brew.new/api'
const LIST = `${API}/v1/domains/dom_1/unsubscribes`

const EXTRA = [
  analyticsEventCountsCommand,
  domainsUnsubscribesListCommand,
  domainsUnsubscribesAddCommand,
  domainsUnsubscribesRemoveCommand,
  domainsUnsubscribesImportCommand,
  domainsUnsubscribesExportCommand,
]

function env(): Record<string, string | undefined> {
  return {
    BREW_CLI_CONFIG_DIR: mkdtempSync(join(tmpdir(), 'brew-cli-test-')),
    BREW_API_KEY: KEY,
  }
}

describe('analytics event-counts', () => {
  const filters = {
    groupBy: ['eventType', 'link'],
    from: '2026-09-01T00:00:00Z',
    to: '2026-09-08T00:00:00Z',
    eventType: 'clicked',
    sendId: 'snd_1',
    emailId: 'em_1',
    recipient: '@clay.com,!ceo@clay.com',
    includeMachineClicks: true,
    limit: 5,
  }

  async function sentRequest(argv: readonly string[]) {
    let sent: Request | undefined
    server.use(
      http.get(`${API}/v1/analytics/events`, ({ request }) => {
        sent = request
        return HttpResponse.json({
          count: 9,
          groups: [{ key: {}, bucket: '2026-09-01T00:00:00-04:00', count: 9 }],
          otherCount: 0,
          range: { from: 'a', to: 'b' },
          truncated: false,
        })
      })
    )
    const result = await runCli(
      ['--brand', 'brand_1', 'analytics', 'event-counts', ...argv],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.stderr).toBe('')
    expect(result.code).toBe(0)
    if (sent === undefined) throw new Error('no request was sent')
    return {
      query: Object.fromEntries(new URL(sent.url).searchParams),
      brand: sent.headers.get('x-brand-id'),
      auth: sent.headers.get('authorization'),
    }
  }

  it.each([
    ['the flag', ['--bucket', 'day', '--time-zone', 'America/New_York']],
    ['--input', ['--input', '{"bucket":"day","timeZone":"America/New_York"}']],
  ])('counts days in the time zone from %s', async (_source, argv) => {
    const { query } = await sentRequest(argv)
    expect(query).toEqual({ bucket: 'day', timeZone: 'America/New_York' })
  })

  it('sends the same filters, brand and key with a time zone as without', async () => {
    const argv = ['--bucket', 'day', '--input', JSON.stringify(filters)]
    const utc = await sentRequest(argv)
    const local = await sentRequest([...argv, '--time-zone', 'Asia/Tokyo'])
    expect(utc.query.groupBy).toBe('eventType,link')
    expect(utc.brand).toBe('brand_1')
    expect(local).toEqual({
      ...utc,
      query: { ...utc.query, timeZone: 'Asia/Tokyo' },
    })
  })

  it('refuses a time zone without --bucket, which the API would ignore', async () => {
    const result = await runCli(
      [
        'analytics',
        'event-counts',
        '--group-by',
        'eventType',
        '--time-zone',
        'America/New_York',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(2)
    expect(result.stderr).toContain('--bucket')
  })

  it('sends groupBy, bucket and the filters to the events read, never a page', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${API}/v1/analytics/events`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          count: 9,
          groups: [{ key: { link: 'https://example.com/a' }, count: 9 }],
          otherCount: 0,
          range: { from: 'a', to: 'b' },
          truncated: false,
        })
      })
    )
    const result = await runCli(
      [
        'analytics',
        'event-counts',
        '--group-by',
        'eventType,link',
        '--bucket',
        'day',
        '--event-type',
        'clicked',
        '--send-id',
        'snd_1',
        '--since',
        '2026-09-01T00:00:00Z',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(url?.searchParams.get('groupBy')).toBe('eventType,link')
    expect(url?.searchParams.get('bucket')).toBe('day')
    expect(url?.searchParams.get('eventType')).toBe('clicked')
    expect(url?.searchParams.get('sendId')).toBe('snd_1')
    expect(url?.searchParams.get('from')).toBe('2026-09-01T00:00:00Z')
    expect(url?.searchParams.has('cursor')).toBe(false)
    expect(url?.searchParams.has('limit')).toBe(false)
    expect((result.json as { count: number }).count).toBe(9)
  })

  it('refuses a count with neither --group-by nor --bucket before any request', async () => {
    const result = await runCli(['analytics', 'event-counts'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(result.code).not.toBe(0)
  })

  it.each([
    ['automationRunId', { groupBy: ['eventType'], automationRunId: 'run_1' }],
    ['cursor', { groupBy: 'eventType', cursor: 'c_1' }],
  ])('refuses %s in --input with a usage error', async (key, body) => {
    const result = await runCli(
      ['analytics', 'event-counts', '--input', JSON.stringify(body)],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(2)
    expect(result.stderr).toContain(key)
  })

  it('accepts groupBy as an array in --input and ignores limit, as the API does', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${API}/v1/analytics/events`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          count: 3,
          groups: [{ key: { eventType: 'opened' }, count: 3 }],
          otherCount: 0,
          range: { from: 'a', to: 'b' },
          truncated: false,
        })
      })
    )
    const result = await runCli(
      [
        'analytics',
        'event-counts',
        '--input',
        JSON.stringify({ groupBy: ['eventType', 'link'], limit: 10 }),
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(url?.searchParams.get('groupBy')).toBe('eventType,link')
    expect(url?.searchParams.has('limit')).toBe(false)
  })

  it.each([true, false])(
    'distinguishes incomplete scans from zero events (truncated=%s)',
    async (truncated) => {
      const body = {
        count: 0,
        groups: [],
        otherCount: 0,
        truncated,
        range: { from: '2026-01-01', to: '2026-01-30' },
        ...(truncated ? { coveredFrom: '2026-01-28' } : {}),
      }
      server.use(
        http.get(`${API}/v1/analytics/events`, () => HttpResponse.json(body))
      )
      const args = ['analytics', 'event-counts', '--group-by', 'device']
      const result = await runCli(args, { env: env(), ttyOut: true })
      expect(result.code).toBe(0)
      if (truncated) {
        expect(result.stdout).toContain('Partial results')
        expect(result.stdout).toContain('2026-01-28')
        expect(result.stdout).toContain('--since')
      } else {
        expect(result.stdout).toBe('No events counted (total 0).\n')
      }
      expect((await runCli([...args, '--json'], { env: env() })).json).toEqual(
        body
      )
    }
  )

  it('shows recipients beside count in the human table when groups carry them', async () => {
    server.use(
      http.get(`${API}/v1/analytics/events`, () =>
        HttpResponse.json({
          count: 12,
          groups: [
            { key: { eventType: 'opened' }, count: 9, recipients: 4 },
            { key: { eventType: 'bounced' }, count: 3 },
          ],
          otherCount: 0,
          range: { from: 'a', to: 'b' },
          truncated: false,
        })
      )
    )
    const result = await runCli(
      ['analytics', 'event-counts', '--group-by', 'eventType'],
      { env: env(), extraCommands: EXTRA, ttyOut: true }
    )
    expect(result.code).toBe(0)
    const [header, opened] = result.stdout.split('\n')
    expect(header).toMatch(/GROUP\s+COUNT\s+RECIPIENTS/)
    expect(opened).toMatch(/eventType=opened\s+9\s+4/)
  })
})

describe('domains unsubscribes', () => {
  it('lists one page, forwarding q, scope, limit and cursor', async () => {
    let url: URL | undefined
    server.use(
      http.get(LIST, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          data: [{ email: 'ada@example.com', scope: 'domain' }],
          pagination: { limit: 10, cursor: null, hasMore: false },
        })
      })
    )
    const result = await runCli(
      [
        'domains',
        'unsubscribes',
        'list',
        'dom_1',
        '--q',
        'ada',
        '--scope',
        'domain',
        '--limit',
        '10',
        '--cursor',
        'c_1',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(url?.searchParams.get('q')).toBe('ada')
    expect(url?.searchParams.get('scope')).toBe('domain')
    expect(url?.searchParams.get('limit')).toBe('10')
    expect(url?.searchParams.get('cursor')).toBe('c_1')
  })

  it('adds addresses with the retry key', async () => {
    let body: unknown
    let key: string | null = null
    server.use(
      http.post(LIST, async ({ request }) => {
        body = await request.json()
        key = request.headers.get('idempotency-key')
        return HttpResponse.json({
          domainId: 'dom_1',
          domainHost: 'mail.example.com',
          summary: { added: 2, alreadyUnsubscribed: 0, created: 0 },
          invalid: [],
        })
      })
    )
    const result = await runCli(
      [
        'domains',
        'unsubscribes',
        'add',
        'dom_1',
        '--email',
        'ada@example.com',
        '--email',
        'bo@example.com',
        '--idempotency-key',
        'add-once',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({ emails: ['ada@example.com', 'bo@example.com'] })
    expect(key).toBe('add-once')
  })

  it('removes one address, encoded into the path', async () => {
    let pathname: string | undefined
    server.use(
      http.delete(`${LIST}/:email`, ({ request }) => {
        pathname = new URL(request.url).pathname
        return HttpResponse.json({
          domainId: 'dom_1',
          domainHost: 'mail.example.com',
          email: 'ada+news@example.com',
          removed: true,
          globallyUnsubscribed: false,
        })
      })
    )
    const result = await runCli(
      ['domains', 'unsubscribes', 'remove', 'dom_1', 'ada+news@example.com'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(pathname).toBe(
      '/api/v1/domains/dom_1/unsubscribes/ada%2Bnews%40example.com'
    )
  })

  it('imports a CSV file with the column to read', async () => {
    let body: unknown
    server.use(
      http.post(`${LIST}/import`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({
          domainId: 'dom_1',
          domainHost: 'mail.example.com',
          summary: { added: 1, alreadyUnsubscribed: 0, created: 0 },
          invalid: [],
        })
      })
    )
    const dir = mkdtempSync(join(tmpdir(), 'brew-cli-csv-'))
    const file = join(dir, 'optouts.csv')
    writeFileSync(file, 'Email\nada@example.com\n')
    const result = await runCli(
      [
        'domains',
        'unsubscribes',
        'import',
        'dom_1',
        '--file',
        file,
        '--column',
        'Email',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({ csv: 'Email\nada@example.com\n', column: 'Email' })
  })

  it('exports the list narrowed by scope', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${LIST}/export`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          domainId: 'dom_1',
          domainHost: 'mail.example.com',
          csv: 'email\nada@example.com\n',
          rowCount: 1,
          truncated: false,
        })
      })
    )
    const result = await runCli(
      ['domains', 'unsubscribes', 'export', 'dom_1', '--scope', 'all'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(url?.searchParams.get('scope')).toBe('all')
    expect((result.json as { csv: string }).csv).toBe(
      'email\nada@example.com\n'
    )

    const human = await runCli(['domains', 'unsubscribes', 'export', 'dom_1'], {
      env: env(),
      extraCommands: EXTRA,
      ttyOut: true,
    })
    expect(human.code).toBe(0)
    expect(human.stdout).toBe('email\nada@example.com\n\n')

    const json = await runCli(
      ['domains', 'unsubscribes', 'export', 'dom_1', '--json'],
      { env: env(), extraCommands: EXTRA, ttyOut: true }
    )
    expect(json.code).toBe(0)
    expect((json.json as { csv: string }).csv).toBe('email\nada@example.com\n')
  })
})
