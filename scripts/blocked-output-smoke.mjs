import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import {
  closeSync,
  constants,
  mkdtempSync,
  openSync,
  readSync,
  rmSync,
} from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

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

function exportContacts(timeout, output = 'pipe') {
  return spawn(
    process.execPath,
    [
      'dist/bin.js',
      'contacts',
      'list',
      '--all',
      '--ndjson',
      '--timeout',
      timeout,
      '--api-url',
      `http://127.0.0.1:${server.address().port}/api`,
    ],
    {
      env: {
        PATH: process.env.PATH ?? '',
        BREW_API_KEY: 'brew_smoke_test_not_a_real_key_0000',
        BREW_CLI_CONFIG_DIR: '/nonexistent-brew-cli-smoke',
      },
      stdio: ['ignore', output, output],
    }
  )
}

async function checkDeadline() {
  const child = exportContacts('2s')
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
  }
}

async function checkSharedPipe(interrupt) {
  const directory = mkdtempSync(join(tmpdir(), 'brew-output-'))
  const pipe = join(directory, 'output')
  execFileSync('mkfifo', [pipe])
  const reader = openSync(pipe, constants.O_RDONLY | constants.O_NONBLOCK)
  const writer = openSync(pipe, 'w')
  const child = exportContacts('30s', writer)
  const watchdog = setTimeout(() => child.kill('SIGKILL'), 7000)
  try {
    const exited = once(child, 'exit')
    const byte = Buffer.alloc(1)
    while (child.exitCode === null && child.signalCode === null) {
      try {
        if (readSync(reader, byte) === 1) {
          child.kill(interrupt)
          break
        }
      } catch (error) {
        if (error.code !== 'EAGAIN') throw error
      }
      await delay(20)
    }
    const [code, signal] = await exited
    assert.equal(byte.toString(), '{', 'CLI never started writing the page')
    assert.equal(
      signal,
      interrupt,
      `Expected ${interrupt}, exited with code ${code}`
    )
    assert.equal(code, null)
  } finally {
    clearTimeout(watchdog)
    if (child.exitCode === null && child.signalCode === null)
      child.kill('SIGKILL')
    closeSync(reader)
    closeSync(writer)
    rmSync(directory, { recursive: true })
  }
}

try {
  await checkDeadline()
  if (process.platform !== 'win32') {
    await checkSharedPipe('SIGINT')
    await checkSharedPipe('SIGTERM')
  }
} finally {
  server.close()
}
