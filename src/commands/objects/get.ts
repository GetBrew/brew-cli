import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { rawRequest } from '../../lib/raw-request'
import { resolveRoutePath } from '../cdp/request'

const route = {
  method: 'GET',
  path: '/v1/objects/{objectType}/{recordId}',
} as const
type Output =
  operations['getCdpObject']['responses'][200]['content']['application/json']

export const objectsGetCommand = defineCommand({
  path: ['objects', 'get'],
  summary: 'Fetch a single custom object record',
  sdkMethod: null,
  isRawTransport: true,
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
    data: await rawRequest<Output>(ctx, {
      method: route.method,
      path: resolveRoutePath(route.path, args),
    }),
  }),
})
