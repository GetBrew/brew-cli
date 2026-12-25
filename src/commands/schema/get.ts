import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { rawRequest } from '../../lib/raw-request'

const route = { method: 'GET', path: '/v1/schema' } as const
type Output =
  operations['getCdpSchema']['responses'][200]['content']['application/json']

export const schemaGetCommand = defineCommand({
  path: ['schema', 'get'],
  summary: 'Read the brand CDP schema catalog',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'read',
  args: [],
  flags: [],
  examples: ['brew-cli schema get'],
  run: async ({ ctx }) => ({
    data: await rawRequest<Output>(ctx, {
      method: route.method,
      path: route.path,
    }),
  }),
})
