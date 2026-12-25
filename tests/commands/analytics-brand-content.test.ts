import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HttpResponse, http } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { analyticsAutomationsCommand } from '../../src/commands/analytics/automations'
import { analyticsCampaignsCommand } from '../../src/commands/analytics/campaigns'
import { analyticsEventsCommand } from '../../src/commands/analytics/events'
import { analyticsSendsGetCommand } from '../../src/commands/analytics/sends/get'
import { analyticsSendsListCommand } from '../../src/commands/analytics/sends/list'
import { analyticsTriggerInstancesListCommand } from '../../src/commands/analytics/trigger-instances/list'
import { brandGetCommand } from '../../src/commands/brand/get'
import { brandGetImagesCommand } from '../../src/commands/brand/get-images'
import { brandUpdateCommand } from '../../src/commands/brand/update'
import { contentAddImageCommand } from '../../src/commands/content/add-image'
import { contentGenerateImageCommand } from '../../src/commands/content/generate-image'
import { contentGifCommand } from '../../src/commands/content/gif'
import { contentHtmlToPngCommand } from '../../src/commands/content/html-to-png'
import { contentTransformCommand } from '../../src/commands/content/transform'
import { templatesGetCommand } from '../../src/commands/templates/get'
import { templatesListCommand } from '../../src/commands/templates/list'
import { server } from '../helpers/msw-server'
import { type RunCliResult, runCli } from '../helpers/run-cli'

const KEY = 'brew_abcdefghijklmnopqrstuvwxyz012345'

const EXTRA = [
  analyticsCampaignsCommand,
  analyticsAutomationsCommand,
  analyticsEventsCommand,
  analyticsSendsListCommand,
  analyticsSendsGetCommand,
  analyticsTriggerInstancesListCommand,
  brandGetCommand,
  brandUpdateCommand,
  brandGetImagesCommand,
  contentGenerateImageCommand,
  contentGifCommand,
  contentTransformCommand,
  contentHtmlToPngCommand,
  contentAddImageCommand,
  templatesListCommand,
  templatesGetCommand,
]

function cli(
  argv: readonly string[],
  options: { readonly ttyOut?: boolean } = {}
): Promise<RunCliResult> {
  return runCli(argv, {
    env: {
      BREW_CLI_CONFIG_DIR: mkdtempSync(join(tmpdir(), 'brew-cli-test-')),
      BREW_API_KEY: KEY,
    },
    extraCommands: EXTRA,
    ...options,
  })
}

const API = 'https://brew.new/api'
const PAGE_DONE = { limit: 100, cursor: null, hasMore: false }
const RANGE = { from: '2026-07-01T00:00:00Z', to: '2026-08-01T00:00:00Z' }

describe('analytics campaigns', () => {
  it('reads the sends root pinned to kind=campaign', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get(`${API}/v1/sends`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({
          data: [{ sendId: 'snd_1', subject: 'Launch', status: 'completed' }],
          pagination: PAGE_DONE,
        })
      })
    )
    const result = await cli(['analytics', 'campaigns'])
    expect(result.code).toBe(0)
    expect(query?.get('kind')).toBe('campaign')
    const data = result.json as { data: Array<{ sendId: string }> }
    expect(data.data[0]?.sendId).toBe('snd_1')
  })
})

describe('analytics automations', () => {
  it('maps --since/--until/--automation onto from/to/automationId', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get(`${API}/v1/analytics/automations`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({
          data: [],
          totals: { runs: 0 },
          range: RANGE,
        })
      })
    )
    const result = await cli([
      'analytics',
      'automations',
      '--since',
      '2026-07-01T00:00:00Z',
      '--until',
      '2026-08-01T00:00:00Z',
      '--automation',
      'am_1',
    ])
    expect(result.code).toBe(0)
    expect(query?.get('from')).toBe('2026-07-01T00:00:00Z')
    expect(query?.get('to')).toBe('2026-08-01T00:00:00Z')
    expect(query?.get('automationId')).toBe('am_1')
  })

  it.each([true, false])(
    'reports partial metrics with hasRows=%s, even when quiet',
    async (hasRows) => {
      const body = {
        data: hasRows
          ? [{ automationId: 'am_1', name: 'Welcome', runs: 1, completed: 1 }]
          : [],
        totals: { runs: 1 },
        range: RANGE,
        truncated: true,
      }
      server.use(
        http.get(`${API}/v1/analytics/automations`, () =>
          HttpResponse.json(body)
        )
      )
      const human = await cli(['analytics', 'automations', '--quiet'], {
        ttyOut: true,
      })
      expect(human.code).toBe(0)
      expect(human.stdout).toContain(
        'Partial results: scan budgets clipped the requested window.'
      )
      expect(human.stdout).toContain(
        hasRows ? 'Welcome' : 'No automation analytics rows.'
      )
      expect(human.stderr).toBe('')

      const json = await cli(['analytics', 'automations', '--json'], {
        ttyOut: true,
      })
      expect(json.code).toBe(0)
      expect(json.json).toEqual(body)
    }
  )

  it('does not mark complete metrics as partial', async () => {
    server.use(
      http.get(`${API}/v1/analytics/automations`, () =>
        HttpResponse.json({
          data: [],
          totals: { runs: 0 },
          range: RANGE,
          truncated: false,
        })
      )
    )
    const result = await cli(['analytics', 'automations'], { ttyOut: true })
    expect(result.code).toBe(0)
    expect(result.stdout).toBe('No automation analytics rows.\n')
  })
})

describe('analytics events', () => {
  it('maps filter flags onto the query fields', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get(`${API}/v1/analytics/events`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({
          data: [{ id: 'evt_1', eventType: 'clicked', domain: 'email' }],
          pagination: PAGE_DONE,
          range: RANGE,
        })
      })
    )
    const result = await cli([
      'analytics',
      'events',
      '--since',
      '2026-08-01T00:00:00Z',
      '--until',
      '2026-08-10T00:00:00Z',
      '--recipient',
      'jane@example.com',
      '--event-type',
      'clicked',
      '--send',
      'snd_1',
    ])
    expect(result.code).toBe(0)
    expect(query?.get('from')).toBe('2026-08-01T00:00:00Z')
    expect(query?.get('to')).toBe('2026-08-10T00:00:00Z')
    expect(query?.get('recipient')).toBe('jane@example.com')
    expect(query?.get('eventType')).toBe('clicked')
    expect(query?.get('sendId')).toBe('snd_1')
  })

  it('drains every page with --all', async () => {
    const pages = [
      {
        data: [{ id: 'evt_1' }],
        pagination: { limit: 1, cursor: 'c1', hasMore: true },
        range: RANGE,
      },
      {
        data: [{ id: 'evt_2' }],
        pagination: { limit: 1, cursor: null, hasMore: false },
        range: RANGE,
      },
    ]
    const cursors: Array<string | null> = []
    server.use(
      http.get(`${API}/v1/analytics/events`, ({ request }) => {
        cursors.push(new URL(request.url).searchParams.get('cursor'))
        return HttpResponse.json(pages[cursors.length - 1])
      })
    )
    const result = await cli(['analytics', 'events', '--all'])
    expect(result.code).toBe(0)
    expect(cursors).toEqual([null, 'c1'])
    const data = result.json as { data: unknown[] }
    expect(data.data).toHaveLength(2)
  })

  it.each([
    ['groupBy', { from: '2026-10-15T00:00:00Z', groupBy: 'eventType' }],
    ['bucket', { eventType: 'delivered', bucket: 'day' }],
    ['groupBy', { groupBy: 'eventType', bucket: 'day' }],
  ])('refuses %s in --input and points at event-counts', async (key, body) => {
    for (const extra of [[], ['--all']]) {
      const result = await cli([
        'analytics',
        'events',
        '--input',
        JSON.stringify(body),
        ...extra,
      ])
      expect(result.code).toBe(2)
      expect(result.stderr).toContain(`\`${key}\``)
      expect(result.stderr).toContain('analytics event-counts')
    }
  })

  it.each([
    { eventType: 'delivered', timeZone: 'America/New_York' },
    { bucket: 'day', timeZone: 'America/New_York' },
  ])(
    'refuses timeZone without pointing at a command that refuses it too',
    async (body) => {
      const result = await cli([
        'analytics',
        'events',
        '--input',
        JSON.stringify(body),
      ])
      expect(result.code).toBe(2)
      expect(result.stderr).toContain('`timeZone`')
      expect(result.stderr).toContain('GET /v1/analytics/events')
      expect(result.stderr).not.toContain('analytics event-counts')
    }
  )
})

describe('analytics sends list', () => {
  it('maps --email/--kind/--status onto the sends-root query', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get(`${API}/v1/sends`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({
          data: [{ sendId: 'snd_1', kind: 'campaign', status: 'completed' }],
          pagination: PAGE_DONE,
        })
      })
    )
    const result = await cli([
      'analytics',
      'sends',
      'list',
      '--email',
      'em_1',
      '--kind',
      'campaign',
      '--status',
      'completed',
    ])
    expect(result.code).toBe(0)
    expect(query?.get('emailId')).toBe('em_1')
    expect(query?.get('kind')).toBe('campaign')
    expect(query?.get('status')).toBe('completed')
  })
})

describe('analytics sends get (derived)', () => {
  it('reads the send detail route and returns the bare row', async () => {
    let requestedPath: string | undefined
    let query: URLSearchParams | undefined
    server.use(
      http.get(`${API}/v1/sends/snd_1`, ({ request }) => {
        const url = new URL(request.url)
        requestedPath = url.pathname
        query = url.searchParams
        return HttpResponse.json({
          sendId: 'snd_1',
          kind: 'campaign',
          status: 'completed',
        })
      })
    )
    const result = await cli([
      'analytics',
      'sends',
      'get',
      'snd_1',
      '--include',
      'events',
    ])
    expect(result.code).toBe(0)
    expect(requestedPath).toBe('/api/v1/sends/snd_1')
    expect(query?.get('include')).toBe('events')
    expect((result.json as { sendId: string }).sendId).toBe('snd_1')
  })

  it("surfaces the API's own 404 instead of a hand-built one", async () => {
    server.use(
      http.get(`${API}/v1/sends/snd_ghost`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'SEND_NOT_FOUND',
              type: 'not_found',
              message: 'No such send',
              suggestion: 'List sends with `brew-cli sends list`.',
              docs: 'https://docs.getbrew.io/api',
            },
          },
          { status: 404 }
        )
      )
    )
    const result = await cli(['analytics', 'sends', 'get', 'snd_ghost'])
    expect(result.code).toBe(1)
    const parsed = JSON.parse(result.stderr) as { error: { code: string } }
    expect(parsed.error.code).toBe('SEND_NOT_FOUND')
  })
})

describe('analytics trigger-instances list', () => {
  it('filters by trigger event on the automations route', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get(`${API}/v1/automations/trigger-instances`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({
          data: [{ triggerInstanceId: 'ti_1', source: 'api', state: 'done' }],
          pagination: PAGE_DONE,
        })
      })
    )
    const result = await cli([
      'analytics',
      'trigger-instances',
      'list',
      '--trigger',
      'tri_1',
    ])
    expect(result.code).toBe(0)
    expect(query?.get('triggerEventId')).toBe('tri_1')
    const data = result.json as { data: Array<{ triggerInstanceId: string }> }
    expect(data.data[0]?.triggerInstanceId).toBe('ti_1')
  })
})

describe('brand get', () => {
  it('passes --include through as the comma query', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get(`${API}/v1/brand`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({
          brand: { name: 'Brew', status: 'completed', ready: true },
          identity: { brandName: 'Brew' },
          logos: [],
        })
      })
    )
    const result = await cli(['brand', 'get', '--include', 'identity,logos'])
    expect(result.code).toBe(0)
    expect(query?.get('include')).toBe('identity,logos')
    expect((result.json as { brand: { ready: boolean } }).brand.ready).toBe(
      true
    )
  })
})

describe('brand update', () => {
  it('requires --input', async () => {
    const result = await cli(['brand', 'update'])
    expect(result.code).toBe(2)
  })

  it('PATCHes the design context', async () => {
    let body: unknown
    server.use(
      http.patch(`${API}/v1/brand`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ brand: { name: 'Brew' } })
      })
    )
    const result = await cli([
      'brand',
      'update',
      '--input',
      '{"identity":{"tagline":"Brew better email"}}',
    ])
    expect(result.code).toBe(0)
    expect(body).toEqual({ identity: { tagline: 'Brew better email' } })
  })
})

describe('brand get-images', () => {
  it('maps --query, --kind and --sort onto q/kind/sort', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get(`${API}/v1/brand/images`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({
          data: [
            {
              assetId: '5bc912f9',
              kind: 'brand',
              url: 'https://cdn.brew.new/img.png',
              width: 1200,
              height: 630,
              addedAt: '2026-09-24T18:02:11.000Z',
            },
          ],
          pagination: PAGE_DONE,
        })
      })
    )
    const result = await cli([
      'brand',
      'get-images',
      '--query',
      'team photo',
      '--kind',
      'brand',
      '--sort',
      'oldest',
    ])
    expect(result.code).toBe(0)
    expect(query?.get('q')).toBe('team photo')
    expect(query?.get('kind')).toBe('brand')
    expect(query?.get('sort')).toBe('oldest')
    expect(query?.has('type')).toBe(false)
    expect(query?.has('aspectRatio')).toBe(false)
  })

  it('refuses the retired --type and --aspect-ratio with the way forward', async () => {
    const type = await cli(['brand', 'get-images', '--type', 'hero'])
    const ratio = await cli(['brand', 'get-images', '--aspect-ratio', '16:9'])
    expect(type.code).toBe(2)
    expect(type.stderr).toContain('--kind')
    expect(ratio.code).toBe(2)
    expect(ratio.stderr).toContain('width and height')
  })

  it('refuses a retired filter given in --input too', async () => {
    const result = await cli([
      'brand',
      'get-images',
      '--input',
      '{"type":"hero"}',
    ])
    expect(result.code).toBe(2)
    expect(result.stderr).toContain('--kind')
  })

  it('is free, search included: no credits note in its help', async () => {
    expect(brandGetImagesCommand.isCredited).not.toBe(true)
    const result = await cli(['brand', 'get-images', '--help'])
    expect(result.code).toBe(0)
    expect(result.stdout).not.toContain('Brew credits')
    expect(result.stdout).not.toContain('1 credit')
  })
})

describe('content generate-image', () => {
  it('requires a prompt', async () => {
    const result = await cli(['content', 'generate-image'])
    expect(result.code).toBe(2)
  })

  it('sends the prompt body', async () => {
    let body: unknown
    server.use(
      http.post(`${API}/v1/content/generate-image`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ url: 'https://cdn.brew.new/gen.png' })
      })
    )
    const result = await cli([
      'content',
      'generate-image',
      '--prompt',
      'hero shot of a ceramic mug',
      '--aspect-ratio',
      '16:9',
    ])
    expect(result.code).toBe(0)
    expect(body).toEqual({
      prompt: 'hero shot of a ceramic mug',
      aspectRatio: '16:9',
    })
  })
})

describe('content gif', () => {
  it('infers from: prompt for a prompt-only call', async () => {
    let body: unknown
    server.use(
      http.post(`${API}/v1/content/gif`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ url: 'https://cdn.brew.new/out.gif' })
      })
    )
    const result = await cli([
      'content',
      'gif',
      '--prompt',
      'steam rising from a coffee cup',
    ])
    expect(result.code).toBe(0)
    expect(body).toEqual({
      from: 'prompt',
      prompt: 'steam rising from a coffee cup',
    })
  })

  it('sends --frame-count and --fps for a generated GIF', async () => {
    let body: unknown
    server.use(
      http.post(`${API}/v1/content/gif`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ gifUrl: 'https://cdn.brew.new/out.gif' })
      })
    )
    const result = await cli([
      'content',
      'gif',
      '--image-url',
      'https://cdn.example.com/mug.png',
      '--prompt',
      'steam rises',
      '--frame-count',
      '12',
      '--fps',
      '8',
    ])
    expect(result.code).toBe(0)
    expect(body).toEqual({
      from: 'image',
      imageUrl: 'https://cdn.example.com/mug.png',
      prompt: 'steam rises',
      frameCount: 12,
      fps: 8,
    })
  })

  it('has no --duration flag: frame count and fps set the length', async () => {
    let called = false
    server.use(
      http.post(`${API}/v1/content/gif`, () => {
        called = true
        return HttpResponse.json({ url: 'https://cdn.brew.new/out.gif' })
      })
    )
    const result = await cli([
      'content',
      'gif',
      '--prompt',
      'steam rising from a coffee cup',
      '--duration',
      '2',
    ])
    expect(result.code).not.toBe(0)
    expect(result.stderr).toContain('--duration')
    expect(called).toBe(false)
  })
})

describe('content transform', () => {
  it.each([
    { args: [], timeoutMs: 30_000, deadlineMs: 300_000 },
    { args: ['--subject', 'bird'], timeoutMs: 300_000 },
    { args: ['--width', '400', '--timeout', '2s'], timeoutMs: 2000 },
    { args: ['--timeout', '10m'], timeoutMs: 600_000 },
  ])(
    'uses a $timeoutMs ms attempt for $args',
    async ({ args, timeoutMs, deadlineMs = timeoutMs }) => {
      const native = vi.spyOn(AbortSignal, 'timeout')
      const timers = vi.spyOn(globalThis, 'setTimeout')
      server.use(
        http.post(`${API}/v1/content/transform`, () =>
          HttpResponse.json({ url: 'https://cdn.example.com/out.png' })
        )
      )
      const result = await cli([
        'content',
        'transform',
        '--url',
        'https://cdn.example.com/in.png',
        ...args,
      ])
      expect(result.code).toBe(0)
      expect([
        ...timers.mock.calls.map(([, ms]) => ms),
        ...native.mock.calls.map(([ms]) => ms),
      ]).toEqual([deadlineMs, timeoutMs])
    }
  )

  it.each([
    {
      args: ['--input', JSON.stringify({ layers: ['sky', 'bird'] })],
      expected: { operation: 'separate_layers', layers: ['sky', 'bird'] },
    },
    {
      args: ['--subject', 'bird'],
      expected: { operation: 'remove_background', subject: 'bird' },
    },
    {
      args: ['--operation', 'svg_layering', '--prompt', 'isolate text'],
      expected: { operation: 'svg_layering', prompt: 'isolate text' },
    },
    {
      args: ['--operation', 'upscale', '--resolution', '4K'],
      expected: { operation: 'upscale', resolution: '4K' },
    },
  ])('selects the transform for $args', async ({ args, expected }) => {
    let body: unknown
    server.use(
      http.post(`${API}/v1/content/transform`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({
          url: 'https://cdn.example.com/out.png',
          width: 128,
          height: 128,
        })
      })
    )
    const imageUrl = 'https://cdn.example.com/hero.png'
    const result = await cli([
      'content',
      'transform',
      '--url',
      imageUrl,
      ...args,
    ])
    expect(result.code).toBe(0)
    expect(body).toEqual({ imageUrl, ...expected })
  })

  it.each([
    ['--input', JSON.stringify({ layerCount: 3 })],
    ['--layer-count', '3'],
  ])('forwards layerCount from %s', async (key, value) => {
    let body: unknown
    server.use(
      http.post(`${API}/v1/content/transform`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ layers: [] })
      })
    )
    const imageUrl = 'https://cdn.example.com/hero.png'
    const result = await cli([
      'content',
      'transform',
      '--url',
      imageUrl,
      key,
      value,
    ])
    expect(result.code).toBe(0)
    expect(body).toEqual({
      operation: 'separate_layers',
      imageUrl,
      layerCount: 3,
    })
  })

  it('defaults to the optimize operation', async () => {
    let body: unknown
    server.use(
      http.post(`${API}/v1/content/transform`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({
          url: 'https://cdn.brew.new/opt.png',
          width: 1200,
          height: 630,
        })
      })
    )
    const result = await cli([
      'content',
      'transform',
      '--url',
      'https://cdn.example.com/hero.png',
    ])
    expect(result.code).toBe(0)
    expect(body).toEqual({
      operation: 'optimize',
      imageUrl: 'https://cdn.example.com/hero.png',
    })
  })
})

describe('content html-to-png', () => {
  it('reads the HTML from --file', async () => {
    let body: unknown
    server.use(
      http.post(`${API}/v1/content/html-to-png`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({
          url: 'https://cdn.brew.new/render.png',
          width: 600,
        })
      })
    )
    const dir = mkdtempSync(join(tmpdir(), 'brew-cli-html-'))
    const htmlPath = join(dir, 'snippet.html')
    writeFileSync(htmlPath, '<p>Hello</p>')
    const result = await cli([
      'content',
      'html-to-png',
      '--file',
      htmlPath,
      '--width',
      '600',
    ])
    expect(result.code).toBe(0)
    expect(body).toEqual({ html: '<p>Hello</p>', width: 600 })
  })
})

describe('content add-image', () => {
  it('adds the image URL to the brand library', async () => {
    let body: unknown
    server.use(
      http.post(`${API}/v1/content/add-image`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({
          url: 'https://cdn.brew.new/mirrored.png',
          width: 800,
          height: 600,
          aspectRatio: '4:3',
          assetId: '5bc912f9',
        })
      })
    )
    const result = await cli([
      'content',
      'add-image',
      '--url',
      'https://cdn.example.com/logo.png',
    ])
    expect(result.code).toBe(0)
    expect(body).toEqual({ imageUrl: 'https://cdn.example.com/logo.png' })
  })
})

describe('templates list', () => {
  it.each([
    ['--cursor', 'resume'],
    ['--input', '{"cursor":"resume"}'],
  ])(
    'does not refetch a repeated starting cursor from %s',
    async (flag, value) => {
      const cursors: Array<string | null> = []
      server.use(
        http.get(`${API}/v1/templates`, ({ request }) => {
          cursors.push(new URL(request.url).searchParams.get('cursor'))
          return HttpResponse.json({
            data: [{ emailId: 'em_1', title: 'Welcome' }],
            pagination: { cursor: 'resume', hasMore: true },
          })
        })
      )
      const result = await cli([
        'templates',
        'list',
        '--all',
        '--quiet',
        flag,
        value,
      ])
      expect(cursors).toEqual(['resume'])
      expect(result.code).toBe(1)
      expect(result.stdout).toBe('')
      expect(JSON.parse(result.stderr).error).toMatchObject({
        code: 'CLI_PAGINATION',
        progress: { rowsFetched: 1, pagesFetched: 1 },
      })
    }
  )

  it('maps gallery filters onto the query', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get(`${API}/v1/templates`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({
          data: [{ emailId: 'em_1', title: 'Welcome', category: 'welcome' }],
          pagination: PAGE_DONE,
        })
      })
    )
    const result = await cli([
      'templates',
      'list',
      '--brand-name',
      'Brew',
      '--category',
      'welcome',
      '--semantic',
      'minimal launch',
    ])
    expect(result.code).toBe(0)
    expect(query?.get('brand')).toBe('Brew')
    expect(query?.get('category')).toBe('welcome')
    expect(query?.get('semantic')).toBe('minimal launch')
    expect(query?.has('limit')).toBe(false)
    const data = result.json as { data: Array<{ emailId: string }> }
    expect(data.data[0]?.emailId).toBe('em_1')
  })
})

describe('templates list count mode (brew-v2#1821)', () => {
  it('prints { count } verbatim, and "N templates" on a TTY', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get(`${API}/v1/templates`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({ count: 167 })
      })
    )
    const json = await cli(['templates', 'list', '--input', '{"count":true}'])
    expect(json.code).toBe(0)
    expect(query?.get('count')).toBe('true')
    expect(json.json).toEqual({ count: 167 })

    const human = await cli(
      ['templates', 'list', '--input', '{"count":true}'],
      {
        ttyOut: true,
      }
    )
    expect(human.code).toBe(0)
    expect(human.stdout).toBe('167 templates\n')
  })

  it('prints a groupBy count as value/count lines, and refuses --all', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get(`${API}/v1/templates`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({
          count: 167,
          groupBy: 'brand',
          groups: [
            { value: 'vercel.com', name: 'Vercel', count: 12 },
            { value: 'linear.app', count: 9 },
          ],
          groupCount: 40,
          ungroupedCount: 3,
          pagination: { limit: 100, cursor: 'grp_2', hasMore: true },
        })
      })
    )
    const result = await cli(
      ['templates', 'list', '--input', '{"count":true,"groupBy":"brand"}'],
      { ttyOut: true }
    )
    expect(result.code).toBe(0)
    expect(query?.get('groupBy')).toBe('brand')
    expect(result.stdout).toBe(
      [
        'BRAND       NAME    COUNT',
        'vercel.com  Vercel  12',
        'linear.app          9',
        '167 templates in total · 40 brands · 3 with no brand · more groups: --cursor grp_2',
        '',
      ].join('\n')
    )

    const all = await cli([
      'templates',
      'list',
      '--all',
      '--input',
      '{"count":true}',
    ])
    expect(all.code).toBe(2)
    expect(String(JSON.parse(all.stderr).error.message)).toContain('--all')
  })
})

describe('templates get', () => {
  const TEMPLATE = {
    templateId: 'seed-vercel-newsletter',
    emailId: 'seed-vercel-newsletter',
    referenceEmailId: 'seed-vercel-newsletter',
    title: 'Vercel Newsletter',
    category: 'newsletter',
    brand: 'vercel.com',
    previewImage: 'https://storage.example.com/templates/seed.png',
    viewUrl: 'https://brew.new/templates/email/seed-vercel-newsletter',
    updatedAt: '2026-04-08T00:00:00.000Z',
  }

  it('reads one template org-wide and passes --include html', async () => {
    let request: Request | undefined
    server.use(
      http.get(`${API}/v1/templates/seed-vercel-newsletter`, (info) => {
        request = info.request
        return HttpResponse.json({ ...TEMPLATE, html: '<html></html>' })
      })
    )
    const result = await runCli(
      ['templates', 'get', 'seed-vercel-newsletter', '--include', 'html'],
      {
        env: {
          BREW_CLI_CONFIG_DIR: mkdtempSync(join(tmpdir(), 'brew-cli-test-')),
          BREW_API_KEY: KEY,
          BREW_BRAND_ID: 'kxbrand1',
        },
        extraCommands: EXTRA,
      }
    )
    expect(result.code).toBe(0)
    expect(request?.method).toBe('GET')
    const url = new URL(request?.url ?? '')
    expect(url.pathname).toBe('/api/v1/templates/seed-vercel-newsletter')
    expect(url.searchParams.get('include')).toBe('html')
    expect(request?.headers.get('x-brand-id')).toBeNull()
    const row = result.json as { referenceEmailId: string; html: string }
    expect(row.referenceEmailId).toBe('seed-vercel-newsletter')
    expect(row.html).toBe('<html></html>')
  })

  it('sends no include unless asked', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${API}/v1/templates/seed-vercel-newsletter`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json(TEMPLATE)
      })
    )
    const result = await cli(['templates', 'get', 'seed-vercel-newsletter'])
    expect(result.code).toBe(0)
    expect(url?.search).toBe('')
    expect((result.json as { templateId: string }).templateId).toBe(
      'seed-vercel-newsletter'
    )
  })

  it("surfaces the API's TEMPLATE_NOT_FOUND", async () => {
    server.use(
      http.get(`${API}/v1/templates/seed-ghost`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'TEMPLATE_NOT_FOUND',
              type: 'not_found',
              message: 'This public template was not found.',
            },
          },
          { status: 404 }
        )
      )
    )
    const result = await cli(['templates', 'get', 'seed-ghost'])
    expect(result.code).toBe(1)
    const parsed = JSON.parse(result.stderr) as { error: { code: string } }
    expect(parsed.error.code).toBe('TEMPLATE_NOT_FOUND')
  })
})

describe('content transform operation inference', () => {
  it('infers resize when sizing knobs are present without --operation', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.post(
        'https://brew.new/api/v1/content/transform',
        async ({ request }) => {
          body = (await request.json()) as Record<string, unknown>
          return HttpResponse.json({
            imageUrl: 'https://cdn.example.com/out.png',
          })
        }
      )
    )
    const result = await cli([
      'content',
      'transform',
      '--url',
      'https://cdn.example.com/hero.png',
      '--width',
      '1200',
      '--height',
      '630',
    ])
    expect(result.code).toBe(0)
    expect(body?.operation).toBe('resize')
    expect(body?.width).toBe(1200)
  })

  it('defaults to optimize for a bare URL', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.post(
        'https://brew.new/api/v1/content/transform',
        async ({ request }) => {
          body = (await request.json()) as Record<string, unknown>
          return HttpResponse.json({
            imageUrl: 'https://cdn.example.com/out.png',
          })
        }
      )
    )
    const result = await cli([
      'content',
      'transform',
      '--url',
      'https://cdn.example.com/hero.png',
    ])
    expect(result.code).toBe(0)
    expect(body).toEqual({
      operation: 'optimize',
      imageUrl: 'https://cdn.example.com/hero.png',
    })
  })
})
