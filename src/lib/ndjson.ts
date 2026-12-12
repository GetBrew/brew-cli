import { assertPaginationProgress, type Page } from './paginate'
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
  const fetchedCursors = new Set<string>()
  let cursor = start
  let rowsFetched = 0
  let pagesFetched = 0
  for (;;) {
    ctx.signal.throwIfAborted()
    const page = await fetchPage(cursor)
    ctx.signal.throwIfAborted()
    const next = page.pagination?.cursor ?? null
    assertPaginationProgress({
      ctx,
      fetchedCursors,
      cursor,
      next,
      rowsFetched: rowsFetched + page.data.length,
      pagesFetched: pagesFetched + 1,
    })
    await writePage(ctx, page.data)
    rowsFetched += page.data.length
    pagesFetched++
    if (next === null) return
    cursor = next
  }
}
