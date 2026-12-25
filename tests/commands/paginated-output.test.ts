import { HttpResponse, http } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import * as output from '../../src/lib/output'
import { ALL_COMMANDS } from '../../src/registry'
import { server } from '../helpers/msw-server'
import { runCli } from '../helpers/run-cli'

const env = {
  BREW_API_KEY: 'brew_cli_test_paginated_output_0000',
  BREW_API_URL: 'https://brew.test/api',
  BREW_BRAND_ID: 'brand_test',
}

const ROWS_KEYS: Readonly<Record<string, string>> = {
  'website-tracking list': 'runs',
  'website-tracking artifacts': 'artifacts',
  'website-tracking emails': 'emails',
}

describe('paginated output', () => {
  for (const spec of ALL_COMMANDS) {
    if (
      spec.commandClass !== 'read' ||
      !spec.flags?.some(({ flag }) => flag === '--all')
    ) {
      continue
    }

    it(`${spec.path.join(' ')} --all skips terminal tables when piped`, async () => {
      const render = vi.spyOn(output, 'renderTable')
      const data = [{ brand: { name: 'Acme' }, target: { kind: 'email' } }]
      const pagination = { cursor: null, hasMore: false }
      const rowsKey = ROWS_KEYS[spec.path.join(' ')]
      const page =
        rowsKey === undefined
          ? { data, pagination }
          : { [rowsKey]: data, nextCursor: null, isDone: true }
      server.use(
        http.all('https://brew.test/api/v1/*', () => HttpResponse.json(page))
      )
      const args = (spec.args ?? []).map((arg) => arg.name)
      const result = await runCli([...spec.path, ...args, '--all'], { env })
      expect(result.code, result.stderr).toBe(0)
      expect(result.json).toMatchObject(page)
      expect(render).not.toHaveBeenCalled()
    })
  }

  it('renders one contact table on a terminal unless --json is set', async () => {
    const render = vi.spyOn(output, 'renderTable')
    const data = [{ email: 'a@example.org' }]
    const pagination = { cursor: null, hasMore: false }
    server.use(
      http.post('https://brew.test/api/v1/contacts/search', () =>
        HttpResponse.json({ data, pagination })
      )
    )
    const options = { env, ttyOut: true }
    const json = await runCli(['contacts', 'search', '--json'], options)
    expect(json.json).toEqual({ data, pagination })
    expect(render).not.toHaveBeenCalled()
    const terminal = await runCli(['contacts', 'search'], options)
    expect(terminal.stdout).toContain('EMAIL')
    expect(terminal.stdout).toContain('a@example.org')
    expect(render).toHaveBeenCalledOnce()
  })
})
