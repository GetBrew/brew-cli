import { defineCommand } from '../../lib/define-command'

const route = { method: 'GET', path: '/v1/schema' } as const

export const schemaGetCommand = defineCommand({
  path: ['schema', 'get'],
  summary: 'Read the brand CDP schema catalog',
  sdkMethod: 'schema.get',
  route,
  commandClass: 'read',
  args: [],
  flags: [],
  examples: ['brew-cli schema get'],
  run: async ({ ctx }) => ({ data: await ctx.client().schema.get() }),
})
