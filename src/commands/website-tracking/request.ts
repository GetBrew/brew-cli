import type { BrewClient } from '../../lib/client'
import type { CommandInvocation } from '../../lib/define-command'
import { flagInt, flagString, requestOptions } from '../../lib/input'
import { collectAll } from '../../lib/paginate'

type TrackingPage<Key extends string> = {
  readonly [K in Key]: ReadonlyArray<unknown>
} & { readonly nextCursor: string | null; readonly isDone: boolean }

export const RUN_ID_ARG = {
  name: 'runId',
  summary: 'Website tracking run ID',
  isRequired: true,
} as const

export function trackingListRunner<Key extends string>(config: {
  readonly call: (
    client: BrewClient,
    input: Readonly<Record<string, unknown>>
  ) => Promise<TrackingPage<Key>>
  readonly rowsKey: Key
  readonly filters: readonly string[]
}) {
  return async ({ ctx, args, flags }: CommandInvocation) => {
    const limit = flagInt(flags.limit, '--limit')
    const cursor = flagString(flags.cursor)
    const filters = Object.fromEntries(
      config.filters.map((key) => [key, flagString(flags[key])])
    )
    const fetchPage = (pageCursor: string | undefined) =>
      config.call(ctx.client(), {
        ...args,
        ...filters,
        limit,
        cursor: pageCursor,
      })
    if (flags.all !== true) {
      return { data: await fetchPage(cursor) }
    }
    const rows = await collectAll(
      ctx,
      async (pageCursor) => {
        const page = await fetchPage(pageCursor)
        return {
          data: page[config.rowsKey],
          pagination: { cursor: page.isDone ? null : page.nextCursor },
        }
      },
      { cursor }
    )
    return { data: { [config.rowsKey]: rows, nextCursor: null, isDone: true } }
  }
}

export function trackingActionRunner(
  call: (
    client: BrewClient,
    input: { readonly runId: string },
    options: ReturnType<typeof requestOptions>
  ) => Promise<unknown>
) {
  return async ({ ctx, args, flags }: CommandInvocation) => ({
    data: await call(
      ctx.client(),
      { runId: args.runId ?? '' },
      requestOptions(flags)
    ),
  })
}
