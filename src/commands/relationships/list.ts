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

const route = { method: 'GET', path: '/v1/relationships' } as const
type Output =
  operations['listCdpRelationships']['responses'][200]['content']['application/json']

export const relationshipsListCommand = defineCommand({
  path: ['relationships', 'list'],
  summary: 'List relationship edges between contacts and custom objects',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'read',
  args: [],
  flags: [
    { flag: '--relationship <name>', summary: 'Relationship type key' },
    { flag: '--from-type <type>', summary: 'Source object type' },
    { flag: '--from-id <id>', summary: 'Source record identifier' },
    { flag: '--to-type <type>', summary: 'Target object type' },
    { flag: '--to-id <id>', summary: 'Target record identifier' },
    LIMIT_FLAG,
    CURSOR_FLAG,
    ALL_FLAG,
  ],
  examples: [
    'brew-cli relationships list --relationship member_of',
    'brew-cli relationships list --from-type contact --from-id a9546d0a-1f90-41f4-9290-760f5986b5f6 --all',
  ],
  run: async ({ ctx, flags }) => {
    const limit = flagInt(flags.limit, '--limit')
    const cursor = flagString(flags.cursor)
    const baseQuery = {
      relationship: flagString(flags.relationship),
      fromType: flagString(flags.fromType),
      fromId: flagString(flags.fromId),
      toType: flagString(flags.toType),
      toId: flagString(flags.toId),
      limit: limit === undefined ? undefined : String(limit),
    }
    const fetchPage = (pageCursor: string | undefined) =>
      rawRequest<Output>(ctx, {
        method: route.method,
        path: route.path,
        query: {
          ...baseQuery,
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
