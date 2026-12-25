import type { CommandInvocation, HttpMethod } from '../../lib/define-command'
import { flagInt, flagString, requestOptions } from '../../lib/input'
import { collectAll } from '../../lib/paginate'
import { rawRequest } from '../../lib/raw-request'
import { resolveRoutePath } from '../cdp/request'

type TrackingRoute = { readonly method: HttpMethod; readonly path: string }

type TrackingPage<Key extends string> = {
  readonly [K in Key]: ReadonlyArray<unknown>
} & { readonly nextCursor: string | null; readonly isDone: boolean }

export const RUN_ID_ARG = {
  name: 'runId',
  summary: 'Website tracking run ID',
  isRequired: true,
} as const

export function trackingListRunner<
  Key extends string,
  Output extends TrackingPage<Key>,
>(config: {
  readonly route: TrackingRoute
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
      rawRequest<Output>(ctx, {
        method: config.route.method,
        path: resolveRoutePath(config.route.path, args),
        query: {
          ...filters,
          limit: limit === undefined ? undefined : String(limit),
          cursor: pageCursor,
        },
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

export function trackingActionRunner<Output>(route: TrackingRoute) {
  return async ({ ctx, args, flags }: CommandInvocation) => ({
    data: await rawRequest<Output>(ctx, {
      method: route.method,
      path: resolveRoutePath(route.path, args),
      ...requestOptions(flags),
    }),
  })
}
