import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { flagInt, flagString } from '../../lib/input'
import {
  ALL_FLAG,
  CURSOR_FLAG,
  collectAll,
  LIMIT_FLAG,
} from '../../lib/paginate'
import { rawRequest } from '../../lib/raw-request'
import { resolveRoutePath } from '../cdp/request'

const route = { method: 'GET', path: '/v1/objects/{objectType}' } as const
type Output =
  operations['listCdpObjects']['responses'][200]['content']['application/json']

export const objectsListCommand = defineCommand({
  path: ['objects', 'list'],
  summary: 'List custom object records for an object type',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'read',
  args: [
    {
      name: 'objectType',
      summary: 'Custom object type key (for example company or subscription)',
      isRequired: true,
    },
  ],
  flags: [
    { flag: '--search <query>', summary: 'Optional text search filter' },
    LIMIT_FLAG,
    CURSOR_FLAG,
    ALL_FLAG,
  ],
  examples: [
    'brew-cli objects list company',
    'brew-cli objects list company --search acme --limit 20',
  ],
  run: async ({ ctx, args, flags }) => {
    const path = resolveRoutePath(route.path, args)
    const search = flagString(flags.search)
    const limit = flagInt(flags.limit, '--limit')
    const cursor = flagString(flags.cursor)
    const fetchPage = (pageCursor: string | undefined) =>
      rawRequest<Output>(ctx, {
        method: route.method,
        path,
        query: {
          search,
          limit: limit === undefined ? undefined : String(limit),
          cursor: pageCursor,
        },
      })
    if (flags.all === true) {
      const rows = await collectAll(ctx, fetchPage, { cursor })
      return {
        data: { data: rows, pagination: { cursor: null, hasMore: false } },
      }
    }
    return { data: await fetchPage(cursor) }
  },
})
