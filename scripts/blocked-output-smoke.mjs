import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'

const server = createServer((_request, response) => {
  response.setHeader('Content-Type', 'application/json')
  response.end(
    JSON.stringify({
      data: [{ id: 'x'.repeat(3_000_000) }],
      pagination: { cursor: null, hasMore: false },
    })
  )
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const child = spawn(
  process.execPath,
  [
    'dist/bin.js',
    'contacts',
    'list',
    '--all',
    '--ndjson',
    '--timeout',
    '2s',
    '--api-url',
    `http://127.0.0.1:${server.address().port}/api`,
  ],
  {
    env: {
      PATH: process.env.PATH ?? '',
      BREW_API_KEY: 'brew_smoke_test_not_a_real_key_0000',
      BREW_CLI_CONFIG_DIR: '/nonexistent-brew-cli-smoke',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  }
)
let stderr = ''
let wrote = false
child.stdout.once('readable', () => {
  wrote = true
})
child.stderr.on('data', (chunk) => {
  stderr += chunk.toString()
})
const watchdog = setTimeout(() => child.kill('SIGKILL'), 7000)
try {
  const [code, signal] = await once(child, 'exit')
  assert.equal(
    signal,
    null,
    'CLI remained blocked on stdout after its deadline'
  )
  assert.equal(code, 1, stderr)
  assert.equal(wrote, true, 'CLI never started writing the page')
  assert.match(stderr, /CLI_TIMEOUT/)
} finally {
  clearTimeout(watchdog)
  server.close()
}
