import { PassThrough, Readable } from 'node:stream'
import { run } from '../../src/cli'
import type { CommandSpec } from '../../src/lib/define-command'
import { readStdinText } from '../../src/lib/stdin'
import type { CliIo } from '../../src/lib/types'
import { ALL_COMMANDS } from '../../src/registry'

export type RunCliOptions = {
  readonly env?: Readonly<Record<string, string | undefined>>
  readonly stdout?: CliIo['stdout']
  readonly stdin?: string | Uint8Array
  readonly readStdin?: CliIo['readStdin']
  readonly promptAnswer?: string
  readonly ttyOut?: boolean
  readonly ttyIn?: boolean
  readonly extraCommands?: readonly CommandSpec[]
  readonly signal?: AbortSignal
}

export type RunCliResult = {
  readonly code: number
  readonly stdout: string
  readonly stderr: string
  readonly json: unknown
}

export async function runCli(
  argv: readonly string[],
  options: RunCliOptions = {}
): Promise<RunCliResult> {
  let stdout = ''
  let stderr = ''
  const out = new PassThrough()
  out.on('data', (chunk: Buffer) => {
    stdout += chunk.toString()
  })
  const err = new PassThrough()
  err.on('data', (chunk: Buffer) => {
    stderr += chunk.toString()
  })
  const io: CliIo = {
    stdout: options.stdout ?? out,
    stderr: err,
    isTtyOut: options.ttyOut ?? false,
    isTtyIn: options.ttyIn ?? false,
    env: options.env ?? {},
    readStdin:
      options.readStdin ??
      ((signal, kind) =>
        readStdinText({
          stream: Readable.from([Buffer.from(options.stdin ?? '')]),
          signal: signal ?? new AbortController().signal,
          kind,
        })),
    readLine: async () => options.promptAnswer ?? '',
    ...(options.signal === undefined ? {} : { signal: options.signal }),
  }
  const code = await run(
    argv,
    io,
    options.extraCommands === undefined
      ? undefined
      : [
          ...ALL_COMMANDS,
          ...options.extraCommands.filter(
            (spec) => !ALL_COMMANDS.includes(spec)
          ),
        ]
  )
  return { code, stdout, stderr, json: tryParse(stdout) }
}

function tryParse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {}
}
