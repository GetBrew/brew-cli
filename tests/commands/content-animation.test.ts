import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../helpers/msw-server'
import { type RunCliResult, runCli } from '../helpers/run-cli'

const KEY = 'brew_abcdefghijklmnopqrstuvwxyz012345'
const API = 'https://brew.new/api'

const RENDERED = {
  gifUrl: 'https://cdn.brew.new/motion/k123/badge.gif',
  stillUrl: 'https://cdn.brew.new/motion/k123/badge.png',
  mp4Url: null,
  contactSheetUrl: 'https://cdn.brew.new/motion/k123/badge-sheet.png',
  sceneUrl: 'https://cdn.brew.new/motion/k123/badge.json',
  format: 'email',
  width: 1200,
  height: 600,
  displayWidth: 600,
  durationMs: 2400,
  frameCount: 48,
  gifBytes: 812_345,
  notes: [],
}

const HTML = '<div class="badge">Sale</div>'
const CSS = '.badge { color: var(--brand-primary); }'
const SCRIPT =
  'export default function build({ anime }) { return anime.createTimeline({ loop: 1 }) }'

function cli(argv: readonly string[]): Promise<RunCliResult> {
  return runCli(argv, {
    env: {
      BREW_CLI_CONFIG_DIR: mkdtempSync(join(tmpdir(), 'brew-cli-test-')),
      BREW_API_KEY: KEY,
    },
  })
}

function sceneFiles(): {
  readonly html: string
  readonly css: string
  readonly script: string
} {
  const dir = mkdtempSync(join(tmpdir(), 'brew-cli-scene-'))
  const files = {
    html: join(dir, 'scene.html'),
    css: join(dir, 'scene.css'),
    script: join(dir, 'scene.mjs'),
  }
  writeFileSync(files.html, HTML)
  writeFileSync(files.css, CSS)
  writeFileSync(files.script, SCRIPT)
  return files
}

describe('content animation', () => {
  it('reads the scene from --html, --css and --script and posts it with the scalars', async () => {
    let body: unknown
    let idempotencyKey: string | null = null
    server.use(
      http.post(`${API}/v1/content/animation`, async ({ request }) => {
        body = await request.json()
        idempotencyKey = request.headers.get('idempotency-key')
        return HttpResponse.json(RENDERED)
      })
    )
    const files = sceneFiles()

    const result = await cli([
      'content',
      'animation',
      '--title',
      'Spring sale badge',
      '--format',
      'email',
      '--html',
      files.html,
      '--css',
      files.css,
      '--script',
      files.script,
      '--height',
      '600',
      '--fps',
      '20',
      '--seed',
      '7',
    ])

    expect(result.stderr).toBe('')
    expect(result.code).toBe(0)
    expect(body).toEqual({
      title: 'Spring sale badge',
      format: 'email',
      html: HTML,
      css: CSS,
      script: SCRIPT,
      height: 600,
      fps: 20,
      seed: 7,
    })
    expect(idempotencyKey).toEqual(expect.any(String))
    expect(result.json).toEqual(RENDERED)
  })

  it('takes the whole scene from --input, flags overriding it', async () => {
    let body: unknown
    let key: string | null = null
    server.use(
      http.post(`${API}/v1/content/animation`, async ({ request }) => {
        key = request.headers.get('idempotency-key')
        body = await request.json()
        return HttpResponse.json(RENDERED)
      })
    )

    const result = await cli([
      'content',
      'animation',
      '--idempotency-key',
      'scene-001',
      '--input',
      JSON.stringify({
        title: 'From JSON',
        format: 'square',
        html: HTML,
        script: SCRIPT,
      }),
      '--format',
      'story',
    ])

    expect(result.code).toBe(0)
    expect(key).toBe('scene-001')
    expect(body).toEqual({
      title: 'From JSON',
      format: 'story',
      html: HTML,
      script: SCRIPT,
    })
  })

  it('refuses a scene without a script before calling the API', async () => {
    const files = sceneFiles()

    const result = await cli([
      'content',
      'animation',
      '--title',
      'No script',
      '--format',
      'email',
      '--html',
      files.html,
    ])

    expect(result.code).toBe(2)
    expect(result.stderr).toContain('--script')
  })

  it('passes a render failure through as the API error envelope', async () => {
    server.use(
      http.post(`${API}/v1/content/animation`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_OPERATION_FAILED',
              type: 'invalid_request',
              message: 'The scene never ends: give the timeline a finite loop.',
              param: 'script',
            },
          },
          { status: 422 }
        )
      )
    )
    const files = sceneFiles()

    const result = await cli([
      'content',
      'animation',
      '--title',
      'Endless',
      '--format',
      'email',
      '--html',
      files.html,
      '--script',
      files.script,
    ])

    expect(result.code).toBe(1)
    const line = result.stderr.trim().split('\n').at(-1) ?? ''
    const envelope = JSON.parse(line) as { error: Record<string, unknown> }
    expect(envelope.error.code).toBe('CONTENT_OPERATION_FAILED')
    expect(envelope.error.param).toBe('script')
  })
})
