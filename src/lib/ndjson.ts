import { type Page, walkPages } from './paginate'
import type { CliContext } from './types'

async function writePage(
  ctx: CliContext,
  rows: readonly unknown[]
): Promise<void> {
  if (rows.length === 0) return
  const chunk = `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`
  const { stdout } = ctx.io
  const { signal } = ctx
  await new Promise<void>((resolve, reject) => {
    const abort = () => reject(signal.reason)
    const cleanup = () => {
      stdout.off('error', fail)
      signal.removeEventListener('abort', abort)
    }
    const fail = (error: Error) => {
      cleanup()
      reject(error)
    }
    stdout.once('error', fail)
    signal.addEventListener('abort', abort, { once: true })
    try {
      stdout.write(chunk, (error) => {
        signal.removeEventListener('abort', abort)
        if (error) {
          reject(error)
          return
        }
        cleanup()
        resolve()
      })
    } catch (error) {
      cleanup()
      reject(error)
    }
  })
}

export async function streamNdjson(
  ctx: CliContext,
  fetchPage: (cursor: string | undefined) => Promise<Page<unknown>>,
  start: string | undefined
): Promise<void> {
  let rowsWritten = 0
  let pagesWritten = 0
  let rowsFetched = 0
  let pagesFetched = 0
  try {
    for await (const page of walkPages(ctx, fetchPage, start)) {
      rowsFetched = page.rowsFetched
      pagesFetched = page.pagesFetched
      ctx.signal.throwIfAborted()
      await writePage(ctx, page.data)
      rowsWritten = rowsFetched
      pagesWritten = pagesFetched
    }
  } catch (error) {
    const drain = ctx.transport.drain()
    ctx.transport.setDrain({
      rowsFetched: drain?.rowsFetched ?? rowsFetched,
      pagesFetched: drain?.pagesFetched ?? pagesFetched,
      rowsWritten,
      pagesWritten,
    })
    throw error
  }
}
