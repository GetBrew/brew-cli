import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HttpResponse, http } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { IDEMPOTENCY_FLAG } from '../../src/lib/input'
import { ALL_COMMANDS } from '../../src/registry'
import { server } from '../helpers/msw-server'
import { runCli } from '../helpers/run-cli'

function env(): Record<string, string> {
  return {
    BREW_API_KEY: 'brew_abcdefghijklmnopqrstuvwxyz012345',
    BREW_CLI_CONFIG_DIR: mkdtempSync(join(tmpdir(), 'brew-cli-preflight-')),
  }
}

const invalidCases: ReadonlyArray<readonly [readonly string[], string]> = [
  [['emails', 'send', 'eml_1'], '--subject is required'],
  [
    ['emails', 'send', 'eml_1', '--subject', 'Hello', '--to', 'qa@example.com'],
    'Campaign sends require --domain',
  ],
  [
    ['emails', 'send', 'eml_1', '--input', 'notjson'],
    '--input must be valid JSON',
  ],
  [
    ['emails', 'send', 'eml_1', '--input', '[]'],
    '--input must be a JSON object',
  ],
  [['contacts', 'delete-many'], '--input is required'],
  [
    ['contacts', 'delete-many', '--input', 'notjson'],
    '--input must be valid JSON',
  ],
  [['contacts', 'delete-many', '--input', '-'], '--input must be valid JSON'],
  [['automations', 'triggers', 'fire', 'trg_1'], '--input is required'],
  [
    ['automations', 'triggers', 'fire', 'trg_1', '--input', 'notjson'],
    '--input must be valid JSON',
  ],
  [
    ['automations', 'triggers', 'fire', 'trg_1', '--input', '-'],
    '--input must be valid JSON',
  ],
  [
    ['automations', 'run', 'auto_1', '--input', 'notjson'],
    '--input must be valid JSON',
  ],
  [
    ['automations', 'run', 'auto_1', '--input', '[]'],
    '--input must be a JSON object',
  ],
  [['api', 'PUT', '/v1/x'], 'Unsupported method'],
  [['api', 'POST', 'v1/x'], 'Path must start'],
  [['api', 'POST', 'https://example.com/x'], 'Path must start'],
  [['api', 'POST', '/v1/x', '--data', 'notjson'], '--data must be valid JSON'],
  [['api', 'POST', '/v1/x', '--data', '-'], '--data must be valid JSON'],
  [['api', 'POST', '/v1/x', '--header', 'not-a-header'], 'Invalid --header'],
]

describe('input validation before confirmation', () => {
  it.each(invalidCases)(
    'rejects %j before approval or HTTP',
    async (argv, message) => {
      let requests = 0
      server.use(
        http.all('*', () => {
          requests += 1
          return HttpResponse.json({})
        })
      )
      const result = await runCli(argv, { env: env() })
      expect(result.code).toBe(2)
      expect(result.stderr).toContain(message)
      expect(result.stdout).not.toContain('confirmationRequired')
      expect(requests).toBe(0)
    }
  )

  it('rejects an invalid request without prompting in an interactive terminal', async () => {
    const result = await runCli(['emails', 'send', 'eml_1'], {
      env: env(),
      ttyIn: true,
      ttyOut: true,
      promptAnswer: 'yes',
    })
    expect(result.code).toBe(2)
    expect(result.stderr).toContain('--subject is required')
    expect(result.stdout).not.toContain('confirmationRequired')
  })

  it.each(
    ALL_COMMANDS.filter(
      (command) =>
        command.confirmSummary !== undefined &&
        (command.flags ?? []).includes(IDEMPOTENCY_FLAG)
    )
  )(
    'rejects an empty idempotency key before the $path gate',
    async (command) => {
      const args = (command.args ?? []).flatMap((arg) =>
        arg.isRequired ? ['fixture_id'] : []
      )
      const result = await runCli(
        [...command.path, ...args, '--idempotency-key='],
        {
          env: env(),
        }
      )
      expect(result.code).toBe(2)
      expect(result.stderr).toContain('--idempotency-key must contain')
      expect(result.stdout).not.toContain('confirmationRequired')
    }
  )

  it.each([
    ['emails', 'send', 'eml_1', '--subject', 'Hello', '--domain', 'dom_1'],
    ['contacts', 'delete-many', '--input', '{"emails":["qa@example.com"]}'],
    ['automations', 'triggers', 'fire', 'trg_1', '--input', '{"payload":{}}'],
    ['automations', 'run', 'auto_1'],
    ['api', 'POST', '/v1/contacts/search', '--data', '{"limit":1}'],
  ])('keeps valid unconfirmed requests gated (%j)', async (...argv) => {
    let requests = 0
    server.use(
      http.all('*', () => {
        requests += 1
        return HttpResponse.json({})
      })
    )
    const result = await runCli(argv, { env: env() })
    expect(result.code).toBe(4)
    expect(result.json).toMatchObject({ confirmationRequired: true })
    expect(requests).toBe(0)
  })

  it('reads prepared send input once and sends the validated body after confirmation', async () => {
    const body = { subject: 'Hello', domainId: 'dom_1', to: 'qa@example.com' }
    const readStdin = vi.fn(async () => JSON.stringify(body))
    const bodies: unknown[] = []
    server.use(
      http.post('https://brew.new/api/v1/sends', async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({ sendId: 'snd_1' })
      })
    )
    const result = await runCli(
      ['emails', 'send', 'eml_1', '--input', '-', '--yes'],
      {
        env: env(),
        readStdin,
      }
    )
    expect(result.code).toBe(0)
    expect(readStdin).toHaveBeenCalledTimes(1)
    expect(bodies).toEqual([{ ...body, emailId: 'eml_1' }])
  })

  it('keeps raw stdin private and requires the same body when replaying approval', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post(
        'https://brew.new/api/v1/contacts/search',
        async ({ request }) => {
          bodies.push(await request.json())
          return HttpResponse.json({ data: [] })
        }
      )
    )
    const environment = env()
    const readStdin = vi.fn(async () => '{"limit":1}')
    const pending = await runCli(
      ['api', 'POST', '/v1/contacts/search', '--data', '-'],
      {
        env: environment,
        readStdin,
        ttyIn: true,
        ttyOut: true,
        promptAnswer: 'yes',
      }
    )
    expect(pending.code).toBe(4)
    expect(readStdin).toHaveBeenCalledTimes(1)
    expect(bodies).toEqual([])
    const { confirmCommand, summary } = pending.json as {
      confirmCommand: string
      summary: string
    }
    expect(confirmCommand).toContain('--data=-')
    expect(confirmCommand).not.toContain('limit')
    expect(summary).toContain('Re-pipe the same JSON')
    const argv = execFileSync(
      'sh',
      ['-c', `set -- ${confirmCommand}; printf '%s\\0' "$@"`],
      {
        encoding: 'utf8',
      }
    )
      .split('\0')
      .slice(0, -1)
    const confirmed = await runCli(argv.slice(1), {
      env: environment,
      stdin: '{"limit":1}',
    })
    expect(confirmed.code).toBe(0)
    expect(bodies).toEqual([{ limit: 1 }])
  })
})
