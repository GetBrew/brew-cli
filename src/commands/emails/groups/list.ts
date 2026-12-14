import type { ListEmailGroupsInput } from '@brew.new/sdk'
import { defineCommand } from '../../../lib/define-command'
import {
  asSdkInput,
  flagInt,
  flagString,
  INPUT_FLAG,
  mergeInput,
  readJsonFlag,
} from '../../../lib/input'
import { renderTable } from '../../../lib/output'
import {
  ALL_FLAG,
  CURSOR_FLAG,
  collectAll,
  LIMIT_FLAG,
} from '../../../lib/paginate'

export const emailsGroupsListCommand = defineCommand({
  path: ['emails', 'groups', 'list'],
  summary: 'List email groups in display order, including Ungrouped',
  sdkMethod: 'emailGroups.list',
  route: { method: 'GET', path: '/v1/email-groups' },
  commandClass: 'read',
  flags: [LIMIT_FLAG, CURSOR_FLAG, ALL_FLAG, INPUT_FLAG],
  examples: [
    'brew-cli emails groups list',
    'brew-cli emails groups list --all --json',
  ],
  run: async ({ ctx, flags }) => {
    const base = await readJsonFlag(ctx, flags.input, '--input')
    const input = mergeInput(base, {
      limit: flagInt(flags.limit, '--limit'),
      cursor: flagString(flags.cursor),
    })
    const fetchPage = (cursor: string | undefined) =>
      ctx.client().emailGroups.list(
        asSdkInput<ListEmailGroupsInput>({
          ...input,
          ...(cursor === undefined ? {} : { cursor }),
        })
      )
    if (flags.all === true) {
      const rows = await collectAll(ctx, fetchPage, {
        cursor: flagString(input.cursor),
      })
      return {
        data: { data: rows, pagination: { cursor: null, hasMore: false } },
        human: () => renderEmailGroups(rows),
      }
    }
    const result = await fetchPage(undefined)
    return { data: result, human: () => renderEmailGroups(result.data) }
  },
})

function renderEmailGroups(rows: ReadonlyArray<unknown>): string {
  if (rows.length === 0) {
    return 'No email groups found.'
  }
  return renderTable(rows as ReadonlyArray<Record<string, unknown>>, [
    { key: 'groupId', header: 'GROUP ID' },
    { key: 'groupName', header: 'GROUP' },
  ])
}
