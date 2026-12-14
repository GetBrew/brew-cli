import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { emailsDeleteCommand } from '../../src/commands/emails/delete'
import { emailsEditCommand } from '../../src/commands/emails/edit'
import { emailsGenerateCommand } from '../../src/commands/emails/generate'
import { emailsGetCommand } from '../../src/commands/emails/get'
import { emailsGroupsListCommand } from '../../src/commands/emails/groups/list'
import { emailsImportCommand } from '../../src/commands/emails/import'
import { emailsListCommand } from '../../src/commands/emails/list'
import { emailsRestoreCommand } from '../../src/commands/emails/restore'
import { emailsSendCommand } from '../../src/commands/emails/send'
import { server } from '../helpers/msw-server'
import { runCli } from '../helpers/run-cli'

const KEY = 'brew_abcdefghijklmnopqrstuvwxyz012345'

const EXTRA = [
  emailsListCommand,
  emailsGroupsListCommand,
  emailsGetCommand,
  emailsGenerateCommand,
  emailsImportCommand,
  emailsEditCommand,
  emailsRestoreCommand,
  emailsDeleteCommand,
  emailsSendCommand,
]

function env(): Record<string, string | undefined> {
  return {
    BREW_CLI_CONFIG_DIR: mkdtempSync(join(tmpdir(), 'brew-cli-test-')),
    BREW_API_KEY: KEY,
  }
}

const EMAILS_URL = 'https://brew.new/api/v1/emails'
const EMAIL_GROUPS_URL = 'https://brew.new/api/v1/email-groups'
const SENDS_URL = 'https://brew.new/api/v1/sends'
const PAGE = { limit: 100, cursor: null, hasMore: false }

describe('emails list', () => {
  it('maps flags onto query parameters', async () => {
    let url: URL | undefined
    server.use(
      http.get(EMAILS_URL, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          data: [
            {
              emailId: 'eml_1',
              title: 'Fall sale',
              status: 'ready',
              updatedAt: '2026-08-01T00:00:00Z',
            },
          ],
          pagination: PAGE,
        })
      })
    )
    const result = await runCli(
      [
        'emails',
        'list',
        '--status',
        'ready',
        '--group-id',
        'grp_lifecycle',
        '--sort-by',
        'createdAt',
        '--since',
        '2026-08-01T00:00:00Z',
        '--until',
        '2026-09-01T00:00:00Z',
        '--limit',
        '10',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(url?.searchParams.get('status')).toBe('ready')
    expect(url?.searchParams.get('groupId')).toBe('grp_lifecycle')
    expect(url?.searchParams.get('sortBy')).toBe('createdAt')
    expect(url?.searchParams.get('from')).toBe('2026-08-01T00:00:00Z')
    expect(url?.searchParams.get('to')).toBe('2026-09-01T00:00:00Z')
    expect(url?.searchParams.get('limit')).toBe('10')
    const data = result.json as { data: Array<{ emailId: string }> }
    expect(data.data[0]?.emailId).toBe('eml_1')
  })

  it('drains every page with --all', async () => {
    const cursors: Array<string | null> = []
    server.use(
      http.get(EMAILS_URL, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor')
        cursors.push(cursor)
        return HttpResponse.json(
          cursor === null
            ? {
                data: [{ emailId: 'eml_1' }],
                pagination: { limit: 1, cursor: 'c1', hasMore: true },
              }
            : {
                data: [{ emailId: 'eml_2' }],
                pagination: { limit: 1, cursor: null, hasMore: false },
              }
        )
      })
    )
    const result = await runCli(['emails', 'list', '--all'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(result.code).toBe(0)
    expect(cursors).toEqual([null, 'c1'])
    const data = result.json as { data: unknown[]; pagination: unknown }
    expect(data.data).toHaveLength(2)
    expect(data.pagination).toEqual({ cursor: null, hasMore: false })
  })

  it('shows the folder name in the GROUP column of the terminal table', async () => {
    server.use(
      http.get(EMAILS_URL, () =>
        HttpResponse.json({
          data: [
            {
              emailId: 'eml_1',
              title: 'Weekly',
              status: 'ready',
              group: { groupId: 'grp_weekly', groupName: 'Weekly update' },
              updatedAt: '2026-10-14T14:00:29.319Z',
            },
            {
              emailId: 'eml_2',
              title: 'Loose',
              status: 'draft',
              group: null,
              updatedAt: '2026-10-13T00:00:00Z',
            },
          ],
          pagination: PAGE,
        })
      )
    )
    const result = await runCli(['emails', 'list'], {
      env: env(),
      extraCommands: EXTRA,
      ttyOut: true,
    })
    expect(result.code).toBe(0)
    const lines = result.stdout.trimEnd().split('\n')
    expect(lines[0]).toMatch(/GROUP/)
    expect(lines[1]).toMatch(
      /^eml_1\s+Weekly\s+ready\s+Weekly update\s+2026-10-14/
    )
    expect(lines[2]).toMatch(/^eml_2\s+Loose\s+draft\s+Ungrouped\s+2026-10-13/)
  })
})

describe('emails groups list', () => {
  it('drains every group page with --all', async () => {
    const cursors: Array<string | null> = []
    server.use(
      http.get(EMAIL_GROUPS_URL, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor')
        cursors.push(cursor)
        return HttpResponse.json(
          cursor === null
            ? {
                data: [{ groupId: 'grp_lifecycle', groupName: 'Lifecycle' }],
                pagination: { limit: 1, cursor: 'c1', hasMore: true },
              }
            : {
                data: [{ groupId: 'ungrouped', groupName: 'Ungrouped' }],
                pagination: { limit: 1, cursor: null, hasMore: false },
              }
        )
      })
    )

    const result = await runCli(['emails', 'groups', 'list', '--all'], {
      env: env(),
      extraCommands: EXTRA,
    })

    expect(result.code).toBe(0)
    expect(cursors).toEqual([null, 'c1'])
    const data = result.json as {
      data: Array<{ groupId: string }>
      pagination: unknown
    }
    expect(data.data.map((group) => group.groupId)).toEqual([
      'grp_lifecycle',
      'ungrouped',
    ])
    expect(data.pagination).toEqual({ cursor: null, hasMore: false })
  })
})

describe('emails get', () => {
  it('reads the detail route and returns the bare row', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${EMAILS_URL}/eml_1`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          emailId: 'eml_1',
          title: 'Fall sale',
          status: 'ready',
          html: '<html></html>',
        })
      })
    )
    const result = await runCli(
      ['emails', 'get', 'eml_1', '--include', 'html,versions'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(url?.pathname).toBe('/api/v1/emails/eml_1')
    expect(url?.searchParams.get('include')).toBe('html,versions')
    expect((result.json as { emailId: string }).emailId).toBe('eml_1')
  })

  it('shows the lang the API returns on the detail row', async () => {
    server.use(
      http.get(`${EMAILS_URL}/eml_1`, () =>
        HttpResponse.json({
          emailId: 'eml_1',
          title: 'Herbstverkauf',
          status: 'ready',
          lang: 'de',
        })
      )
    )
    const result = await runCli(['emails', 'get', 'eml_1'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(result.code).toBe(0)
    expect((result.json as { lang: string }).lang).toBe('de')
  })

  it("surfaces the API's own 404 instead of a hand-built one", async () => {
    server.use(
      http.get(`${EMAILS_URL}/eml_ghost`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'EMAIL_NOT_FOUND',
              type: 'not_found',
              message: 'No such design',
              suggestion: 'List designs with `brew-cli emails list`.',
              docs: 'https://docs.getbrew.io/api',
            },
          },
          { status: 404 }
        )
      )
    )
    const result = await runCli(['emails', 'get', 'eml_ghost'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(result.code).toBe(1)
    const parsed = JSON.parse(result.stderr) as { error: { code: string } }
    expect(parsed.error.code).toBe('EMAIL_NOT_FOUND')
  })
})

describe('emails generate', () => {
  it('posts the prompt and prints a heartbeat', async () => {
    let body: unknown
    server.use(
      http.post(EMAILS_URL, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { emailId: 'eml_new', status: 'ready' },
          { status: 201 }
        )
      })
    )
    const result = await runCli(
      [
        'emails',
        'generate',
        '--prompt',
        'Fall launch email',
        '--group-id',
        'grp_launches',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({
      prompt: 'Fall launch email',
      groupId: 'grp_launches',
    })
    expect(result.stderr).toContain('Generating email')
  })

  it('sends --subject-line as subjectLine', async () => {
    let body: unknown
    server.use(
      http.post(EMAILS_URL, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { emailId: 'eml_new', status: 'ready' },
          { status: 201 }
        )
      })
    )
    const result = await runCli(
      [
        'emails',
        'generate',
        '--prompt',
        'Fall launch email',
        '--subject-line',
        'Fall arrivals are here',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({
      prompt: 'Fall launch email',
      subjectLine: 'Fall arrivals are here',
    })
  })

  it('sends --title as title, the canvas name', async () => {
    let body: unknown
    server.use(
      http.post(EMAILS_URL, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { emailId: 'eml_new', status: 'ready', title: 'Newsletter Welcome' },
          { status: 201 }
        )
      })
    )
    const result = await runCli(
      [
        'emails',
        'generate',
        '--prompt',
        'Welcome email',
        '--title',
        'Newsletter Welcome',
        '--subject-line',
        'Welcome to Brew',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({
      prompt: 'Welcome email',
      title: 'Newsletter Welcome',
      subjectLine: 'Welcome to Brew',
    })
  })

  it('sends --lang as lang', async () => {
    let body: unknown
    server.use(
      http.post(EMAILS_URL, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { emailId: 'eml_new', status: 'ready' },
          { status: 201 }
        )
      })
    )
    const result = await runCli(
      ['emails', 'generate', '--prompt', 'Willkommens-E-Mail', '--lang', 'de'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({ prompt: 'Willkommens-E-Mail', lang: 'de' })
  })

  it('requires a prompt', async () => {
    const result = await runCli(['emails', 'generate'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(result.code).toBe(2)
  })
})

describe('emails import', () => {
  it('refuses an 8-bit Windows-1252 .eml on stdin without suggesting iconv', async () => {
    let requests = 0
    server.use(
      http.post(`${EMAILS_URL}/import`, () => {
        requests += 1
        return HttpResponse.json({ emailId: 'eml_imp' }, { status: 201 })
      })
    )
    const eml = Buffer.concat([
      Buffer.from(
        'Subject: Hi\r\nContent-Type: text/html; charset=windows-1252\r\n' +
          'Content-Transfer-Encoding: 8bit\r\n\r\n<p>Jos'
      ),
      Buffer.from([0xe9]),
      Buffer.from('</p>\r\n'),
    ])
    const result = await runCli(
      ['emails', 'import', '--file', '-', '--format', 'eml', '--json'],
      { env: env(), stdin: eml, extraCommands: EXTRA }
    )
    expect(result.code).toBe(2)
    expect(requests).toBe(0)
    const { error } = JSON.parse(result.stderr) as {
      error: { code: string; message: string }
    }
    expect(error.code).toBe('CLI_USAGE')
    expect(error.message).toContain(
      'stdin is not UTF-8 (line 5 has byte 0xE9), so nothing was sent. An .eml must be UTF-8'
    )
    expect(error.message).not.toContain('iconv')
  })

  it('takes the eml format from --input when the flag is absent', async () => {
    const result = await runCli(
      ['emails', 'import', '--input', '{"format":"eml"}', '--file', '-'],
      {
        env: env(),
        stdin: Buffer.from([0x4a, 0x6f, 0x73, 0xe9]),
        extraCommands: EXTRA,
      }
    )
    expect(result.code).toBe(2)
    expect(result.stderr).toContain('An .eml must be UTF-8')
  })

  it('reads --file and posts the typed body', async () => {
    let body: unknown
    server.use(
      http.post(`${EMAILS_URL}/import`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ emailId: 'eml_imp' }, { status: 201 })
      })
    )
    const dir = mkdtempSync(join(tmpdir(), 'brew-cli-import-'))
    const filePath = join(dir, 'legacy.html')
    writeFileSync(filePath, '<html><body>Hi</body></html>')
    const result = await runCli(
      [
        'emails',
        'import',
        '--file',
        filePath,
        '--format',
        'html',
        '--title',
        'Legacy',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({
      format: 'html',
      content: '<html><body>Hi</body></html>',
      title: 'Legacy',
    })
  })

  it('sends --subject-line as subjectLine', async () => {
    let body: unknown
    server.use(
      http.post(`${EMAILS_URL}/import`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ emailId: 'eml_imp' }, { status: 201 })
      })
    )
    const dir = mkdtempSync(join(tmpdir(), 'brew-cli-import-'))
    const filePath = join(dir, 'legacy.html')
    writeFileSync(filePath, '<html><body>Hi</body></html>')
    const result = await runCli(
      [
        'emails',
        'import',
        '--file',
        filePath,
        '--format',
        'html',
        '--subject-line',
        'This month at Brew',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toMatchObject({ subjectLine: 'This month at Brew' })
  })
})

describe('emails edit', () => {
  it('patches the design with the prompt', async () => {
    let body: unknown
    server.use(
      http.patch(`${EMAILS_URL}/eml_1`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ emailId: 'eml_1', status: 'ready' })
      })
    )
    const result = await runCli(
      ['emails', 'edit', 'eml_1', '--prompt', 'Tighten the hero copy'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({ prompt: 'Tighten the hero copy' })
    expect(result.stderr).toContain('Editing email')
  })

  it('patches subject-only without an AI prompt (no generation heartbeat)', async () => {
    let body: unknown
    server.use(
      http.patch(`${EMAILS_URL}/eml_1`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ emailId: 'eml_1', status: 'ready' })
      })
    )
    const result = await runCli(
      ['emails', 'edit', 'eml_1', '--subject-line', 'Your September roundup'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({ subjectLine: 'Your September roundup' })
    expect(result.stderr).toContain('Setting the subject line')
    expect(result.stderr).not.toContain('Editing email')
  })

  it('patches lang-only without an AI prompt (no generation heartbeat)', async () => {
    let body: unknown
    server.use(
      http.patch(`${EMAILS_URL}/eml_1`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ emailId: 'eml_1', status: 'ready' })
      })
    )
    const result = await runCli(
      ['emails', 'edit', 'eml_1', '--lang', 'zh-Hant'],
      {
        env: env(),
        extraCommands: EXTRA,
      }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({ lang: 'zh-Hant' })
    expect(result.stderr).toContain('Setting the language')
    expect(result.stderr).not.toContain('Editing email')
  })

  it('sends both when a prompt and a lang are given', async () => {
    let body: unknown
    server.use(
      http.patch(`${EMAILS_URL}/eml_1`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ emailId: 'eml_1', status: 'ready' })
      })
    )
    const result = await runCli(
      [
        'emails',
        'edit',
        'eml_1',
        '--prompt',
        'Translate the copy into French',
        '--lang',
        'fr',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({
      prompt: 'Translate the copy into French',
      lang: 'fr',
    })
    expect(result.stderr).toContain('Editing email')
  })

  it('sends both when a prompt and a subject line are given', async () => {
    let body: unknown
    server.use(
      http.patch(`${EMAILS_URL}/eml_1`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ emailId: 'eml_1', status: 'ready' })
      })
    )
    const result = await runCli(
      [
        'emails',
        'edit',
        'eml_1',
        '--prompt',
        'Tighten the hero copy',
        '--subject-line',
        'Fall arrivals are here',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({
      prompt: 'Tighten the hero copy',
      subjectLine: 'Fall arrivals are here',
    })
    expect(result.stderr).toContain('Editing email')
  })

  it('renames through --input without a prompt (no AI run)', async () => {
    let body: unknown
    server.use(
      http.patch(`${EMAILS_URL}/eml_1`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ emailId: 'eml_1', status: 'ready' })
      })
    )
    const result = await runCli(
      ['emails', 'edit', 'eml_1', '--input', '{"title":"Fall sale v2"}'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({ title: 'Fall sale v2' })
    expect(result.stderr).toContain('no AI run')
    expect(result.stderr).not.toContain('Editing email')
  })

  it('moves the design between groups through --input, null meaning Ungrouped', async () => {
    const bodies: unknown[] = []
    server.use(
      http.patch(`${EMAILS_URL}/eml_1`, async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({ emailId: 'eml_1', status: 'ready' })
      })
    )
    const moved = await runCli(
      ['emails', 'edit', 'eml_1', '--input', '{"groupId":"grp_7Hq2"}'],
      { env: env(), extraCommands: EXTRA }
    )
    const ungrouped = await runCli(
      ['emails', 'edit', 'eml_1', '--input', '{"groupId":null}'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(moved.code).toBe(0)
    expect(ungrouped.code).toBe(0)
    expect(bodies).toEqual([{ groupId: 'grp_7Hq2' }, { groupId: null }])
  })

  it('renames and moves with flags, no --input needed', async () => {
    const bodies: unknown[] = []
    server.use(
      http.patch(`${EMAILS_URL}/eml_1`, async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({ emailId: 'eml_1', status: 'ready' })
      })
    )
    const moved = await runCli(
      [
        'emails',
        'edit',
        'eml_1',
        '--title',
        'Fall sale v2',
        '--group-id',
        'grp_7Hq2',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    const ungrouped = await runCli(['emails', 'edit', 'eml_1', '--ungroup'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(moved.code).toBe(0)
    expect(ungrouped.code).toBe(0)
    expect(bodies).toEqual([
      { title: 'Fall sale v2', groupId: 'grp_7Hq2' },
      { groupId: null },
    ])
    expect(moved.stderr).toContain('no AI run')
  })

  it('refuses --group-id with --ungroup before any request', async () => {
    const result = await runCli(
      ['emails', 'edit', 'eml_1', '--group-id', 'grp_7Hq2', '--ungroup'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(2)
    expect(result.stderr).toContain('conflict')
  })

  it('clears a named language with --clear-lang (lang: null, no AI run)', async () => {
    let body: unknown
    server.use(
      http.patch(`${EMAILS_URL}/eml_1`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ emailId: 'eml_1', status: 'ready' })
      })
    )
    const result = await runCli(['emails', 'edit', 'eml_1', '--clear-lang'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(result.code).toBe(0)
    expect(body).toEqual({ lang: null })
    expect(result.stderr).toContain('Setting the language')
    expect(result.stderr).not.toContain('Editing email')
  })

  it('refuses --lang with --clear-lang before any request', async () => {
    const result = await runCli(
      ['emails', 'edit', 'eml_1', '--lang', 'fr', '--clear-lang'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(2)
    expect(result.stderr).toContain('conflict')
  })

  it('requires a prompt or one envelope field (or --input)', async () => {
    const result = await runCli(['emails', 'edit', 'eml_1'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(result.code).toBe(2)
    expect(result.stderr).toContain('--group-id')
  })
})

describe('emails restore', () => {
  it('posts the version id to restore', async () => {
    let body: unknown
    server.use(
      http.post(`${EMAILS_URL}/eml_1/restore`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({
          emailId: 'eml_1',
          emailVersionId: 'emv_7Hq2',
        })
      })
    )
    const result = await runCli(
      ['emails', 'restore', 'eml_1', '--to-version', 'emv_7Hq2'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({ emailVersionId: 'emv_7Hq2' })
  })

  it('requires --to-version', async () => {
    const result = await runCli(['emails', 'restore', 'eml_1'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(result.code).toBe(2)
  })
})

describe('emails delete (confirmation protocol)', () => {
  it('exits 4 with an envelope when unconfirmed', async () => {
    const result = await runCli(['emails', 'delete', 'eml_1'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(result.code).toBe(4)
    const envelope = result.json as Record<string, unknown>
    expect(envelope.confirmationRequired).toBe(true)
    expect(envelope.summary).toContain('eml_1')
    expect(envelope.confirmCommand).toBe(
      'brew-cli emails delete --yes -- eml_1'
    )
  })

  it('deletes with --yes', async () => {
    server.use(
      http.delete(`${EMAILS_URL}/eml_1`, () =>
        HttpResponse.json({ emailId: 'eml_1', deleted: true })
      )
    )
    const result = await runCli(['emails', 'delete', 'eml_1', '--yes'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(result.code).toBe(0)
    expect((result.json as { deleted: boolean }).deleted).toBe(true)
  })
})

describe('emails send', () => {
  it('sends a test without any confirmation gate', async () => {
    let body: unknown
    server.use(
      http.post(SENDS_URL, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { sendId: 'snd_test', status: 'sent' },
          { status: 201 }
        )
      })
    )
    const result = await runCli(
      [
        'emails',
        'send',
        'eml_1',
        '--test',
        '--to',
        'qa@example.com',
        '--subject',
        'Preview',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({
      emailId: 'eml_1',
      test: true,
      subject: 'Preview',
      to: 'qa@example.com',
    })
  })

  it('gates a campaign send without --yes', async () => {
    const result = await runCli(
      [
        'emails',
        'send',
        'eml_1',
        '--subject',
        'Fall sale',
        '--domain',
        'dom_1',
        '--audience',
        'aud_1',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(4)
    const envelope = result.json as {
      confirmationRequired: boolean
      summary: string
    }
    expect(envelope.confirmationRequired).toBe(true)
    expect(envelope.summary).toContain('eml_1')
    expect(envelope.summary).toContain('aud_1')
  })

  it('posts the campaign body with --yes', async () => {
    let body: unknown
    server.use(
      http.post(SENDS_URL, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { sendId: 'snd_1', status: 'scheduled' },
          { status: 201 }
        )
      })
    )
    const result = await runCli(
      [
        'emails',
        'send',
        'eml_1',
        '--subject',
        'Fall sale',
        '--domain',
        'dom_1',
        '--audience',
        'aud_1',
        '--schedule-at',
        '2026-09-01T09:00:00Z',
        '--yes',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({
      emailId: 'eml_1',
      subject: 'Fall sale',
      domainId: 'dom_1',
      audienceId: 'aud_1',
      scheduledAt: '2026-09-01T09:00:00Z',
    })
  })

  it('names the Gmail connection and deadline before sending through the SDK', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post(SENDS_URL, async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(
          { sendId: 'snd_1', status: 'queued' },
          { status: 202 }
        )
      })
    )
    const stopAt = '2099-01-01T00:00:00Z'
    const args = [
      'emails',
      'send',
      'eml_1',
      '--subject',
      'Newsletter',
      '--audience',
      'aud_1',
      '--gmail',
      'conn_1',
      '--stop-at',
      stopAt,
    ]
    const confirmation = await runCli(args, {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(confirmation.code).toBe(4)
    expect(confirmation.json).toMatchObject({
      summary: expect.stringContaining('Gmail connection conn_1'),
      confirmCommand: expect.stringContaining(stopAt),
    })
    expect(bodies).toEqual([])
    const result = await runCli([...args, '--yes'], {
      env: env(),
      extraCommands: EXTRA,
    })
    expect(result.code).toBe(0)
    expect(bodies).toEqual([
      {
        emailId: 'eml_1',
        subject: 'Newsletter',
        audienceId: 'aud_1',
        delivery: { provider: 'gmail', connectionId: 'conn_1' },
        stopAt,
      },
    ])
  })

  it('compares Gmail instants across UTC date boundaries on leap day', async () => {
    const scheduledAt = '2096-02-29T00:30:00+14:00'
    const stopAt = '2096-02-28T23:45:00-08:00'
    let body: unknown
    server.use(
      http.post(SENDS_URL, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { sendId: 'snd_1', status: 'queued' },
          { status: 202 }
        )
      })
    )
    const result = await runCli(
      [
        'emails',
        'send',
        'eml_1',
        '--subject',
        'Newsletter',
        '--audience',
        'aud_1',
        '--gmail',
        'conn_1',
        '--schedule-at',
        scheduledAt,
        '--stop-at',
        stopAt,
        '--yes',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body).toMatchObject({ scheduledAt, stopAt })
  })

  it('accepts Gmail delivery via stdin', async () => {
    let body: unknown
    server.use(
      http.post(SENDS_URL, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { sendId: 'snd_1', status: 'queued' },
          { status: 202 }
        )
      })
    )
    const input = {
      subject: 'Newsletter',
      audienceId: 'aud_1',
      delivery: { provider: 'gmail', connectionId: 'conn_1' },
    }
    const result = await runCli(
      ['emails', 'send', 'eml_1', '--input', '-', '--yes'],
      {
        env: env(),
        extraCommands: EXTRA,
        stdin: JSON.stringify(input),
      }
    )
    expect(result.code).toBe(0)
    expect(body).toEqual({ ...input, emailId: 'eml_1' })
  })

  it.each([
    ['--gmail', 'conn_1', '--domain', 'dom_1'],
    ['--gmail', 'conn_1', '--test', '--to', 'qa@example.com'],
    ['--domain', 'dom_1', '--stop-at', '2099-01-01T00:00:00Z'],
    ['--gmail', 'conn_1', '--input', '{"from":{"email":"other@example.com"}}'],
    ['--gmail', 'conn_1', '--input', '{"smartSend":true}'],
    ['--gmail', 'conn_1', '--stop-at', 'bad-date'],
    ['--gmail', 'conn_1', '--stop-at', '2099-02-31T00:00:00Z'],
    ['--gmail', 'conn_1', '--stop-at', '2100-02-29T12:00:00+04:00'],
    ['--gmail', 'conn_1', '--schedule-at', '2099-04-31T23:30:00-02:00'],
    ['--gmail', 'conn_1', '--schedule-at', '2099-01-01T24:00:00Z'],
    ['--gmail', 'conn_1', '--stop-at', '2099-01-01T23:00:00+24:00'],
    ['--gmail', 'conn_1', '--stop-at', '2099-01-01'],
    ['--gmail', 'conn_1', '--stop-at', '2099-01-01T13:30:00'],
    [
      '--gmail',
      'conn_1',
      '--schedule-at',
      '2099-01-01T10:00:00',
      '--stop-at',
      '2099-01-01T12:00:00Z',
    ],
    [
      '--gmail',
      'conn_1',
      '--schedule-at',
      '2099-01-01T00:00:00Z',
      '--stop-at',
      '2098-01-01T00:00:00Z',
    ],
  ])('rejects incompatible Gmail settings (%j)', async (...options) => {
    const result = await runCli(
      [
        'emails',
        'send',
        'eml_1',
        '--subject',
        'Newsletter',
        '--yes',
        ...options,
      ],
      {
        env: env(),
        extraCommands: EXTRA,
      }
    )
    expect(result.code).toBe(2)
  })

  it('requires --domain or --gmail for a campaign send', async () => {
    const result = await runCli(
      ['emails', 'send', 'eml_1', '--subject', 'Fall sale', '--yes'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(2)
  })
})

describe('stdin confirmation after reading to EOF', () => {
  it('returns a replayable confirmation instead of prompting on exhausted stdin', async () => {
    let dispatches = 0
    server.use(
      http.post(`https://brew.new/api/v1/sends`, () => {
        dispatches += 1
        return HttpResponse.json({ sendId: 'send_1' })
      })
    )
    const input = {
      subject: 'Confirmed campaign',
      domainId: 'dom_1',
      to: 'qa@example.com',
    }
    const result = await runCli(['emails', 'send', 'eml_1', '--input', '-'], {
      env: env(),
      stdin: JSON.stringify(input),
      ttyIn: true,
      ttyOut: true,
      promptAnswer: 'yes',
    })
    expect(result.code).toBe(4)
    expect(result.json).toMatchObject({ confirmationRequired: true })
    expect(dispatches).toBe(0)
    expect(
      (result.json as { confirmCommand: string }).confirmCommand
    ).toContain('Confirmed campaign')
  })
})

describe('emails send with --input bodies (gate awareness)', () => {
  it.each([['--input', '-'], ['--input=-']])(
    'sends a stdin test request without the campaign confirmation gate (%j)',
    async (...inputArgs) => {
      const input = {
        test: true,
        subject: 'Preview',
        to: 'qa@example.com',
      }
      const bodies: unknown[] = []
      server.use(
        http.post(SENDS_URL, async ({ request }) => {
          bodies.push(await request.json())
          return HttpResponse.json({ status: 'completed', recipient: input.to })
        })
      )
      const result = await runCli(['emails', 'send', 'eml_1', ...inputArgs], {
        env: env(),
        stdin: JSON.stringify(input),
        extraCommands: EXTRA,
      })
      expect(result.code).toBe(0)
      expect(bodies).toEqual([{ ...input, emailId: 'eml_1' }])
      expect(result.json).toEqual({ status: 'completed', recipient: input.to })
    }
  )

  it.each([['--input', '-'], ['--input=-']])(
    'confirms the scoped stdin campaign and replays its body without stdin (%j)',
    async (...inputArgs) => {
      const input = {
        emailId: 'eml_other',
        subject: "Operator's launch",
        domainId: 'dom_1',
        audienceId: 'aud_9',
        scheduledAt: '2099-01-01T00:00:00Z',
      }
      const bodies: unknown[] = []
      let key: string | null | undefined
      server.use(
        http.post(SENDS_URL, async ({ request }) => {
          bodies.push(await request.json())
          key = request.headers.get('Idempotency-Key')
          return HttpResponse.json(
            { status: 'scheduled', sendId: 'snd_1' },
            { status: 202 }
          )
        })
      )
      const environment = env()
      const result = await runCli(
        [
          'emails',
          'send',
          'eml_1',
          ...inputArgs,
          '--idempotency-key',
          'send-stdin-retry',
        ],
        { env: environment, stdin: JSON.stringify(input), extraCommands: EXTRA }
      )
      expect(result.code).toBe(4)
      expect(bodies).toEqual([])
      const { summary, confirmCommand } = result.json as {
        summary: string
        confirmCommand: string
      }
      expect(summary).toContain('email eml_1')
      expect(summary).toContain('audience aud_9')
      expect(summary).toContain('at 2099-01-01T00:00:00Z')
      const argv = execFileSync(
        'sh',
        ['-c', `set -- ${confirmCommand}; printf '%s\\0' "$@"`],
        { encoding: 'utf8' }
      )
        .split('\0')
        .slice(0, -1)
      expect(argv[0]).toBe('brew-cli')
      const confirmed = await runCli(argv.slice(1), {
        env: environment,
        extraCommands: EXTRA,
      })
      expect(confirmed.code).toBe(0)
      expect(bodies).toEqual([{ ...input, emailId: 'eml_1' }])
      expect(key).toBe('send-stdin-retry')
    }
  )

  it('skips the gate when --input carries test:true, and it reaches the wire', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.post(SENDS_URL, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ status: 'sent', recipient: 'qa@x.com' })
      })
    )
    const result = await runCli(
      [
        'emails',
        'send',
        'eml_1',
        '--input',
        '{"test":true,"to":"qa@x.com","subject":"Preview"}',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body?.test).toBe(true)
    expect(body?.to).toBe('qa@x.com')
  })

  it('names the --input audience and schedule in the confirmation summary', async () => {
    const result = await runCli(
      [
        'emails',
        'send',
        'eml_1',
        '--subject',
        'Fall sale',
        '--domain',
        'dom_1',
        '--input',
        '{"audienceId":"aud_9","scheduledAt":"2027-01-01T00:00:00Z"}',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(4)
    const summary = (result.json as { summary: string }).summary
    expect(summary).toContain('audience aud_9')
    expect(summary).toContain('at 2027-01-01T00:00:00Z')
    expect(summary).not.toContain(' now')
  })

  it('keeps test:true on the wire when --test is set against a contradicting --input', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.post(SENDS_URL, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ status: 'sent', recipient: 'qa@x.com' })
      })
    )
    const result = await runCli(
      [
        'emails',
        'send',
        'eml_1',
        '--test',
        '--to',
        'qa@x.com',
        '--subject',
        'Preview',
        '--input',
        '{"test":false}',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(body?.test).toBe(true)
  })

  it('requires --to for a --test send', async () => {
    const result = await runCli(
      ['emails', 'send', 'eml_1', '--test', '--subject', 'Preview'],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(2)
  })
})

describe('--input cannot retarget the positional id', () => {
  it('pins the PATCH to the named email even when --input names another', async () => {
    let path = ''
    let body: Record<string, unknown> | undefined
    server.use(
      http.patch(`${EMAILS_URL}/eml_A`, async ({ request }) => {
        path = new URL(request.url).pathname
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ emailId: 'eml_A' })
      })
    )
    const result = await runCli(
      [
        'emails',
        'edit',
        'eml_A',
        '--input',
        '{"emailId":"eml_B","prompt":"Rewrite the hero"}',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(path).toBe('/api/v1/emails/eml_A')
    expect(body?.emailId).toBeUndefined()
  })
})

describe('idempotency key plumbing', () => {
  it('sends the exact --idempotency-key header on generate', async () => {
    let idempotency: string | null = null
    server.use(
      http.post(EMAILS_URL, ({ request }) => {
        idempotency = request.headers.get('idempotency-key')
        return HttpResponse.json({ emailId: 'eml_1' }, { status: 201 })
      })
    )
    const result = await runCli(
      [
        'emails',
        'generate',
        '--prompt',
        'Welcome email',
        '--idempotency-key',
        'idem-42',
      ],
      { env: env(), extraCommands: EXTRA }
    )
    expect(result.code).toBe(0)
    expect(idempotency).toBe('idem-42')
  })
})
