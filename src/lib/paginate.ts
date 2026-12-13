import { CliPaginationError } from './errors'
import { progress } from './output'
import type { CliContext } from './types'

export type Page<T> = {
  readonly data: ReadonlyArray<T>
  readonly pagination?: {
    readonly cursor: string | null
  }
}

export async function collectAll<T>(
  ctx: CliContext,
  fetchPage: (cursor: string | undefined) => Promise<Page<T>>,
  options?: { readonly cursor?: string | undefined }
): Promise<ReadonlyArray<T>> {
  const rows: T[] = []
  for await (const page of walkPages(ctx, fetchPage, options?.cursor)) {
    rows.push(...page.data)
    if (page.hasNext) {
      progress(ctx, `Fetched ${rows.length} rows (page ${page.pagesFetched})…`)
    }
  }
  return rows
}

export async function* walkPages<T>(
  ctx: CliContext,
  fetchPage: (cursor: string | undefined) => Promise<Page<T>>,
  start: string | undefined
) {
  let cursor = start
  let pagesFetched = 0
  let rowsFetched = 0
  const fetchedCursors = new Set<string>()
  for (;;) {
    let page: Page<T>
    try {
      ctx.signal.throwIfAborted()
      page = await fetchPage(cursor)
      pagesFetched++
      rowsFetched += page.data.length
      ctx.signal.throwIfAborted()
    } catch (error) {
      if (pagesFetched > 0) {
        ctx.transport.setDrain({
          rowsFetched,
          pagesFetched,
          restartOriginal: true,
        })
      }
      throw error
    }
    const next = page.pagination?.cursor ?? null
    assertPaginationProgress({
      ctx,
      fetchedCursors,
      cursor,
      next,
      rowsFetched,
      pagesFetched,
    })
    yield { data: page.data, pagesFetched, rowsFetched, hasNext: next !== null }
    if (next === null) return
    cursor = next
  }
}

export function assertPaginationProgress({
  ctx,
  fetchedCursors,
  cursor,
  next,
  rowsFetched,
  pagesFetched,
}: {
  readonly ctx: CliContext
  readonly fetchedCursors: Set<string>
  readonly cursor: string | undefined
  readonly next: string | null
  readonly rowsFetched: number
  readonly pagesFetched: number
}): void {
  if (cursor !== undefined) {
    fetchedCursors.add(cursor)
  }
  if (next !== null && fetchedCursors.has(next)) {
    ctx.transport.setDrain({ rowsFetched, pagesFetched })
    throw new CliPaginationError(next)
  }
}

export const ALL_FLAG = {
  flag: '--all',
  summary: 'Follow the cursor and return every page as one result',
} as const

export function limitFlag(defaultSize: number) {
  return {
    flag: '--limit <n>',
    summary: `Page size, 1-100 (default ${defaultSize})`,
  } as const
}

export const LIMIT_FLAG = limitFlag(100)

export const CURSOR_FLAG = {
  flag: '--cursor <cursor>',
  summary: 'Opaque pagination cursor from a previous page',
} as const
