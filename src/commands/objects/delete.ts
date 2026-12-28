import { defineCommand } from '../../lib/define-command'

const route = {
  method: 'DELETE',
  path: '/v1/objects/{objectType}/{recordId}',
} as const

export const objectsDeleteCommand = defineCommand({
  path: ['objects', 'delete'],
  summary: 'Delete a custom object record',
  sdkMethod: 'objects.delete',
  route,
  commandClass: 'destructive',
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
    'brew-cli objects delete company 7b0c4c1e-6d1f-4a53-9d0e-0c5f5a1b2c3d --yes',
  ],
  confirmSummary: ({ args }) =>
    `Delete ${args.objectType ?? 'object'} record ${args.recordId ?? ''}.`,
  run: async ({ ctx, args }) => ({
    data: await ctx.client().objects.delete({
      objectType: args.objectType ?? '',
      recordId: args.recordId ?? '',
    }),
  }),
})
