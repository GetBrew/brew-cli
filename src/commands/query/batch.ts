import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/query/batch' } as const
type Output =
  operations['queryCdpDataBatch']['responses'][200]['content']['application/json']
type Input =
  operations['queryCdpDataBatch']['requestBody']['content']['application/json']

export const queryBatchCommand = defineCommand({
  path: ['query', 'batch'],
  summary: 'Execute a batch of structured CDP queries',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'read',
  args: [],
  flags: [INPUT_FLAG],
  examples: [
    'brew-cli query batch --input \'{"queries":[{"id":"total","query":{"mode":"count","target":"contact"}}]}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation),
  run: cdpJsonRunner<Output, Input>({ route, idempotency: 'none' }),
})
