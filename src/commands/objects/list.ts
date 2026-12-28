import type { ListObjectsInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, flagInt, flagString } from '../../lib/input'
import {
  ALL_FLAG,
  CURSOR_FLAG,
  collectAll,
  LIMIT_FLAG,
} from '../../lib/paginate'

const route = { method: 'GET', path: '/v1/objects/{objectType}' } as const

export const objectsListCommand = defineCommand({
  path: ['objects', 'list'],
  summary: 'List custom object records for an object type',
  sdkMethod: 'objects.list',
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
    const cursor = flagString(flags.cursor)
    const base = {
      objectType: args.objectType,
      search: flagString(flags.search),
      limit: flagInt(flags.limit, '--limit'),
    }
    const fetchPage = (pageCursor: string | undefined) =>
      ctx
        .client()
        .objects.list(
          asSdkInput<ListObjectsInput>({ ...base, cursor: pageCursor })
        )
    if (flags.all === true) {
      const rows = await collectAll(ctx, fetchPage, { cursor })
      return {
        data: { data: rows, pagination: { cursor: null, hasMore: false } },
      }
    }
    return { data: await fetchPage(cursor) }
  },
})
