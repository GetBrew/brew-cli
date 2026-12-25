import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/query/funnel' } as const
type Output =
  operations['queryCdpFunnel']['responses'][200]['content']['application/json']
type Input =
  operations['queryCdpFunnel']['requestBody']['content']['application/json']

export const queryFunnelCommand = defineCommand({
  path: ['query', 'funnel'],
  summary: 'Run a multi-step CDP conversion funnel query',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'read',
  args: [],
  flags: [INPUT_FLAG],
  examples: [
    'brew-cli query funnel --input \'{"steps":[{"name":"Signup","eventKind":"user_signed_up"},{"name":"Purchase","eventKind":"purchase"}]}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation),
  run: cdpJsonRunner<Output, Input>({ route, idempotency: 'none' }),
})
