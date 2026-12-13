import { createInterface } from 'node:readline/promises'
import { run } from './cli'
import { exitCodeForSignal } from './lib/errors'
import { createInterrupter, type Interrupter } from './lib/interrupt'
import { readStdinText } from './lib/stdin'
import type { CliIo } from './lib/types'

function realIo(interrupter: Interrupter): CliIo {
  const { signal } = interrupter
  return {
    stdout: process.stdout,
    stderr: process.stderr,
    isTtyOut: process.stdout.isTTY === true,
    isTtyIn: process.stdin.isTTY === true,
    env: process.env,
    signal,
    readStdin: (readSignal = signal, kind) =>
      readStdinText({ stream: process.stdin, signal: readSignal, kind }),
    readLine: async (prompt: string) => {
      const rl = createInterface({
        input: process.stdin,
        output: process.stderr,
      })
      rl.on('SIGINT', () => {
        interrupter.trigger('SIGINT')
      })
      try {
        return await rl.question(prompt, { signal })
      } finally {
        rl.close()
      }
    },
  }
}

const interrupter = createInterrupter({
  source: process,
  stderr: process.stderr,
  exit: (code) => process.exit(code),
})
const code = await run(process.argv.slice(2), realIo(interrupter))
interrupter.settle()
process.exitCode = code

const drainTimeoutMs = 1000
const received = interrupter.received()
if (
  received !== undefined &&
  code === exitCodeForSignal(received) &&
  process.platform !== 'win32'
) {
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, drainTimeoutMs)
    process.stderr.write('', () => {
      clearTimeout(timer)
      resolve()
    })
  })
  process.removeAllListeners(received)
  process.kill(process.pid, received)
} else if (code !== 0 && process.stdout.writableLength > 0) {
  setTimeout(() => process.exit(code), drainTimeoutMs).unref()
}
