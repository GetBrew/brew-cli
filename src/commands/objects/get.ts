import { defineCommand } from '../../lib/define-command'

const route = {
  method: 'GET',
  path: '/v1/objects/{objectType}/{recordId}',
} as const

export const objectsGetCommand = defineCommand({
  path: ['objects', 'get'],
  summary: 'Fetch a single custom object record',
  sdkMethod: 'objects.get',
  route,
  commandClass: 'read',
  args: [
    {
      name: 'objectType',
      summary: 'Custom object type key',
      isRequired: true,
    },
    {
      name: 'recordId',
      summary: 'Custom object record identifier',
      isRequired: true,
    },
  ],
  flags: [],
  examples: [
    'brew-cli objects get company 7b0c4c1e-6d1f-4a53-9d0e-0c5f5a1b2c3d',
  ],
  run: async ({ ctx, args }) => ({
    data: await ctx.client().objects.get({
      objectType: args.objectType ?? '',
      recordId: args.recordId ?? '',
    }),
  }),
})
