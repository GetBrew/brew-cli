import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { rawRequest } from '../../lib/raw-request'
import { resolveRoutePath } from '../cdp/request'

const route = {
  method: 'DELETE',
  path: '/v1/objects/{objectType}/{recordId}',
} as const
type Output =
  operations['deleteCdpObject']['responses'][200]['content']['application/json']

export const objectsDeleteCommand = defineCommand({
  path: ['objects', 'delete'],
  summary: 'Delete a custom object record',
  sdkMethod: null,
  isRawTransport: true,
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
    data: await rawRequest<Output>(ctx, {
      method: route.method,
      path: resolveRoutePath(route.path, args),
    }),
  }),
})
