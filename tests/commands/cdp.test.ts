import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../helpers/msw-server'
import { runCli } from '../helpers/run-cli'

const API = 'https://brew.new/api'

function env(): Record<string, string | undefined> {
  return {
    BREW_CLI_CONFIG_DIR: mkdtempSync(join(tmpdir(), 'brew-cdp-')),
    BREW_API_KEY: 'brew_abcdefghijklmnopqrstuvwxyz012345',
    BREW_BRAND_ID: 'brand_1',
  }
}

function confirmationArgv(confirmation: unknown): string[] {
  if (
    typeof confirmation !== 'object' ||
    confirmation === null ||
    !('confirmCommand' in confirmation) ||
    typeof confirmation.confirmCommand !== 'string'
  ) {
    throw new Error('Missing confirmation')
  }
  return execFileSync(
    'sh',
    ['-c', `set -- ${confirmation.confirmCommand}; printf '%s\\0' "$@"`],
    { encoding: 'utf8' }
  )
    .split('\0')
    .slice(1, -1)
}

describe('CDP CLI commands', () => {
  it('reads contacts timeline with all documented query flags', async () => {
    let seenUrl: URL | undefined
    server.use(
      http.get(`${API}/v1/contacts/:email/timeline`, ({ request }) => {
        seenUrl = new URL(request.url)
        return HttpResponse.json({
          contactId: 'con_1',
          contact: { contactId: 'con_1', email: 'ada+1@example.com' },
          recency: {},
          events: [],
        })
      })
    )
    const result = await runCli(
      [
        'contacts',
        'timeline',
        'ada+1@example.com',
        '--event-kinds',
        'purchase,email_opened',
        '--engagement',
        'countable',
        '--include-recency-for',
        'purchase',
        '--from',
        '2026-01-01T00:00:00Z',
        '--to',
        '2026-02-01T00:00:00Z',
        '--limit',
        '25',
        '--json',
      ],
      { env: env() }
    )
    expect(result.code).toBe(0)
    expect(seenUrl?.pathname).toBe(
      '/api/v1/contacts/ada%2B1%40example.com/timeline'
    )
    expect(Object.fromEntries(seenUrl?.searchParams ?? [])).toEqual({
      eventKinds: 'purchase,email_opened',
      engagement: 'countable',
      includeRecencyFor: 'purchase',
      from: '2026-01-01T00:00:00Z',
      to: '2026-02-01T00:00:00Z',
      limit: '25',
    })
  })

  it('requires confirmation on contacts merge and preserves piped stdin input', async () => {
    let seenBody: unknown
    let seenKey: string | null = null
    server.use(
      http.post(`${API}/v1/contacts/merge`, async ({ request }) => {
        seenBody = await request.json()
        seenKey = request.headers.get('idempotency-key')
        return HttpResponse.json({
          contactId: 'con_target',
          absorbedContactId: 'con_source',
          merged: true,
          aliasIds: ['con_source'],
          contact: null,
        })
      })
    )
    const payload = {
      source: { email: 'old@example.com' },
      target: { email: 'ada@example.com' },
    }
    const gated = await runCli(
      ['contacts', 'merge', '--input', '-', '--json'],
      {
        env: env(),
        stdin: JSON.stringify(payload),
      }
    )
    expect(gated.code).toBe(4)
    expect(seenBody).toBeUndefined()

    const confirmed = await runCli(confirmationArgv(gated.json), { env: env() })
    expect(confirmed.code).toBe(0)
    expect(seenBody).toEqual(payload)
    expect(seenKey).toBeTruthy()
  })

  it('requires confirmation on contacts erase and sends no body', async () => {
    let seenPath: string | undefined
    let seenBody: string | undefined
    let seenKey: string | null = null
    server.use(
      http.post(`${API}/v1/contacts/:email/erase`, async ({ request }) => {
        seenPath = new URL(request.url).pathname
        seenBody = await request.text()
        seenKey = request.headers.get('idempotency-key')
        return HttpResponse.json({
          contactId: 'con_1',
          erased: true,
          erasedContactIds: ['con_1'],
          erasedEvents: 3,
        })
      })
    )
    const gated = await runCli(
      ['contacts', 'erase', 'ada+1@example.com', '--json'],
      { env: env() }
    )
    expect(gated.code).toBe(4)
    expect(seenPath).toBeUndefined()

    const confirmed = await runCli(
      [
        'contacts',
        'erase',
        'ada+1@example.com',
        '--idempotency-key',
        'erase-1',
        '--yes',
        '--json',
      ],
      { env: env() }
    )
    expect(confirmed.code).toBe(0)
    expect(seenPath).toBe('/api/v1/contacts/ada%2B1%40example.com/erase')
    expect(seenBody).toBe('')
    expect(seenKey).toBe('erase-1')
  })

  it.each([
    {
      argv: [
        'collect',
        'identify',
        '--email',
        'ada@example.com',
        '--user-id',
        'usr_1',
      ],
      path: '/api/v1/collect/identify',
      expectedBody: { email: 'ada@example.com', userId: 'usr_1' },
      status: 201,
    },
    {
      argv: [
        'collect',
        'track',
        '--event',
        'purchase',
        '--email',
        'ada@example.com',
      ],
      path: '/api/v1/collect/track',
      expectedBody: { event: 'purchase', email: 'ada@example.com' },
      status: 202,
    },
    {
      argv: [
        'collect',
        'group',
        '--group-id',
        'co_1',
        '--object-type',
        'company',
        '--email',
        'ada@example.com',
      ],
      path: '/api/v1/collect/group',
      expectedBody: {
        groupId: 'co_1',
        objectType: 'company',
        email: 'ada@example.com',
      },
      status: 200,
    },
    {
      argv: [
        'collect',
        'alias',
        '--previous-id',
        'anon_1',
        '--user-id',
        'usr_1',
      ],
      path: '/api/v1/collect/alias',
      expectedBody: { previousId: 'anon_1', userId: 'usr_1' },
      status: 200,
    },
    {
      argv: [
        'collect',
        'batch',
        '--input',
        '{"batch":[{"type":"track","event":"ping","email":"ada@example.com"}]}',
      ],
      path: '/api/v1/collect/batch',
      expectedBody: {
        batch: [{ type: 'track', event: 'ping', email: 'ada@example.com' }],
      },
      status: 200,
    },
  ])(
    'sends $path with idempotency key for $argv',
    async ({ argv, path, expectedBody, status }) => {
      let seenBody: unknown
      let seenKey: string | null = null
      let seenBrand: string | null = null
      server.use(
        http.post(`https://brew.new${path}`, async ({ request }) => {
          seenBody = await request.json()
          seenKey = request.headers.get('idempotency-key')
          seenBrand = request.headers.get('x-brand-id')
          return HttpResponse.json({ ok: true }, { status })
        })
      )
      const result = await runCli([...argv, '--json'], { env: env() })
      expect(result.code).toBe(0)
      expect(seenBody).toEqual(expectedBody)
      expect(seenKey).toBeTruthy()
      expect(seenBrand).toBe('brand_1')
    }
  )

  it('supports objects list (--all), upsert, get, and confirmed delete', async () => {
    const listCursors: Array<string | null> = []
    let upsertBody: unknown
    let getPath: string | undefined
    let deletePath: string | undefined

    server.use(
      http.get(`${API}/v1/objects/:objectType`, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor')
        listCursors.push(cursor)
        const isSecond = cursor === 'c2'
        return HttpResponse.json({
          data: [{ recordId: isSecond ? 'co_2' : 'co_1' }],
          pagination: {
            limit: 1,
            cursor: isSecond ? null : 'c2',
            hasMore: !isSecond,
          },
        })
      }),
      http.post(`${API}/v1/objects/:objectType`, async ({ request }) => {
        upsertBody = await request.json()
        return HttpResponse.json(
          {
            objectType: 'company',
            recordId: 'co_1',
            upsertResult: 'created',
            version: 1,
            object: null,
          },
          { status: 201 }
        )
      }),
      http.get(`${API}/v1/objects/:objectType/:recordId`, ({ request }) => {
        getPath = new URL(request.url).pathname
        return HttpResponse.json({ objectType: 'company', recordId: 'co/1' })
      }),
      http.delete(`${API}/v1/objects/:objectType/:recordId`, ({ request }) => {
        deletePath = new URL(request.url).pathname
        return HttpResponse.json({
          objectType: 'company',
          recordId: 'co/1',
          deleted: true,
        })
      })
    )

    const listed = await runCli(
      ['objects', 'list', 'company', '--search', 'acme', '--all', '--json'],
      { env: env() }
    )
    expect(listed.code).toBe(0)
    expect(listCursors).toEqual([null, 'c2'])
    expect((listed.json as { data: Array<unknown> }).data).toEqual([
      { recordId: 'co_1' },
      { recordId: 'co_2' },
    ])

    const upserted = await runCli(
      [
        'objects',
        'upsert',
        'company',
        '--record-id',
        'co_1',
        '--input',
        '{"attributes":{"name":"Acme"}}',
        '--json',
      ],
      { env: env() }
    )
    expect(upserted.code).toBe(0)
    expect(upsertBody).toEqual({
      recordId: 'co_1',
      attributes: { name: 'Acme' },
    })

    const fetched = await runCli(
      ['objects', 'get', 'company', 'co/1', '--json'],
      {
        env: env(),
      }
    )
    expect(fetched.code).toBe(0)
    expect(getPath).toBe('/api/v1/objects/company/co%2F1')

    const gated = await runCli(
      ['objects', 'delete', 'company', 'co/1', '--json'],
      { env: env() }
    )
    expect(gated.code).toBe(4)
    expect(deletePath).toBeUndefined()

    const deleted = await runCli(confirmationArgv(gated.json), { env: env() })
    expect(deleted.code).toBe(0)
    expect(deletePath).toBe('/api/v1/objects/company/co%2F1')
  })

  it('supports relationships list, upsert, delete confirmation, and missing flag rejection', async () => {
    let listParams: Record<string, string> | undefined
    let upsertBody: unknown
    let deleteParams: Record<string, string> | undefined

    server.use(
      http.get(`${API}/v1/relationships`, ({ request }) => {
        listParams = Object.fromEntries(new URL(request.url).searchParams)
        return HttpResponse.json({
          data: [],
          pagination: { limit: 10, cursor: null, hasMore: false },
        })
      }),
      http.post(`${API}/v1/relationships`, async ({ request }) => {
        upsertBody = await request.json()
        return HttpResponse.json({ upserted: true })
      }),
      http.delete(`${API}/v1/relationships`, ({ request }) => {
        deleteParams = Object.fromEntries(new URL(request.url).searchParams)
        return HttpResponse.json({ deleted: true })
      })
    )

    const listed = await runCli(
      [
        'relationships',
        'list',
        '--relationship',
        'member_of',
        '--from-type',
        'contact',
        '--from-id',
        'con_1',
        '--to-type',
        'company',
        '--to-id',
        'co_1',
        '--limit',
        '10',
        '--cursor',
        'c1',
        '--json',
      ],
      { env: env() }
    )
    expect(listed.code).toBe(0)
    expect(listParams).toEqual({
      relationship: 'member_of',
      fromType: 'contact',
      fromId: 'con_1',
      toType: 'company',
      toId: 'co_1',
      limit: '10',
      cursor: 'c1',
    })

    const upserted = await runCli(
      [
        'relationships',
        'upsert',
        '--relationship',
        'member_of',
        '--from-type',
        'contact',
        '--from-id',
        'con_1',
        '--to-type',
        'company',
        '--to-id',
        'co_1',
        '--json',
      ],
      { env: env() }
    )
    expect(upserted.code).toBe(0)
    expect(upsertBody).toEqual({
      relationship: 'member_of',
      fromType: 'contact',
      fromId: 'con_1',
      toType: 'company',
      toId: 'co_1',
    })

    const missing = await runCli(
      [
        'relationships',
        'delete',
        '--relationship',
        'member_of',
        '--yes',
        '--json',
      ],
      { env: env() }
    )
    expect(missing.code).toBe(2)

    const deleteArgs = [
      'relationships',
      'delete',
      '--relationship',
      'member_of',
      '--from-type',
      'contact',
      '--from-id',
      'con_1',
      '--to-type',
      'company',
      '--to-id',
      'co_1',
      '--json',
    ]
    const gated = await runCli(deleteArgs, { env: env() })
    expect(gated.code).toBe(4)
    expect(deleteParams).toBeUndefined()

    const deleted = await runCli(confirmationArgv(gated.json), { env: env() })
    expect(deleted.code).toBe(0)
    expect(deleteParams).toEqual({
      relationship: 'member_of',
      fromType: 'contact',
      fromId: 'con_1',
      toType: 'company',
      toId: 'co_1',
    })
  })

  it('supports query run, query batch, query funnel, search run, schema get, and schema patch', async () => {
    const idempotencyHeaders: Array<string | null> = []
    let searchBody: unknown
    let patchBody: unknown

    server.use(
      http.post(`${API}/v1/query`, ({ request }) => {
        idempotencyHeaders.push(request.headers.get('idempotency-key'))
        return HttpResponse.json({ result: { count: 7 } })
      }),
      http.post(`${API}/v1/query/batch`, ({ request }) => {
        idempotencyHeaders.push(request.headers.get('idempotency-key'))
        return HttpResponse.json({ succeeded: 1, failed: 0, results: [] })
      }),
      http.post(`${API}/v1/query/funnel`, ({ request }) => {
        idempotencyHeaders.push(request.headers.get('idempotency-key'))
        return HttpResponse.json({ steps: [], overallConversionRate: 0.4 })
      }),
      http.post(`${API}/v1/search`, async ({ request }) => {
        idempotencyHeaders.push(request.headers.get('idempotency-key'))
        searchBody = await request.json()
        return HttpResponse.json({
          data: [],
          pagination: { limit: 10, cursor: null, hasMore: false },
          totalMatched: 0,
          warnings: [],
        })
      }),
      http.get(`${API}/v1/schema`, () =>
        HttpResponse.json({
          generation: 1,
          brandTimeZone: 'UTC',
          objects: [],
          edges: [],
          audiences: [],
          eventKinds: [],
        })
      ),
      http.patch(`${API}/v1/schema`, async ({ request }) => {
        patchBody = await request.json()
        return HttpResponse.json({
          generation: 2,
          brandTimeZone: 'America/New_York',
          objects: [],
          edges: [],
          audiences: [],
          eventKinds: [],
        })
      })
    )

    expect(
      (
        await runCli(
          [
            'query',
            'run',
            '--input',
            '{"query":{"mode":"count","target":"contact"}}',
            '--explain',
            '--json',
          ],
          { env: env() }
        )
      ).code
    ).toBe(0)

    expect(
      (
        await runCli(
          [
            'query',
            'batch',
            '--input',
            '{"queries":[{"id":"q1","query":{"mode":"count","target":"contact"}}]}',
            '--json',
          ],
          { env: env() }
        )
      ).code
    ).toBe(0)

    expect(
      (
        await runCli(
          [
            'query',
            'funnel',
            '--input',
            '{"steps":[{"name":"Signup","eventKind":"user_signed_up"}]}',
            '--json',
          ],
          { env: env() }
        )
      ).code
    ).toBe(0)

    expect(
      (
        await runCli(
          [
            'search',
            'run',
            '--query',
            'acme',
            '--target',
            'company',
            '--search-mode',
            'fuzzy',
            '--limit',
            '10',
            '--include-total',
            '--json',
          ],
          { env: env() }
        )
      ).code
    ).toBe(0)
    expect(searchBody).toEqual({
      query: 'acme',
      target: 'company',
      searchMode: 'fuzzy',
      limit: 10,
      includeTotal: true,
    })
    expect(idempotencyHeaders).toEqual([null, null, null, null])

    const schema = await runCli(['schema', 'get', '--json'], { env: env() })
    expect(schema.code).toBe(0)
    expect((schema.json as { generation: number }).generation).toBe(1)

    const patched = await runCli(
      [
        'schema',
        'patch',
        '--expected-generation',
        '0',
        '--brand-time-zone',
        'America/New_York',
        '--json',
      ],
      { env: env() }
    )
    expect(patched.code).toBe(0)
    expect(patchBody).toEqual({
      expectedGeneration: 0,
      brandTimeZone: 'America/New_York',
    })

    const negativeGen = await runCli(
      ['schema', 'patch', '--expected-generation', '-1', '--json'],
      { env: env() }
    )
    expect(negativeGen.code).toBe(2)

    const emptyGen = await runCli(
      ['schema', 'patch', '--expected-generation', '', '--json'],
      { env: env() }
    )
    expect(emptyGen.code).toBe(2)
  })
})
