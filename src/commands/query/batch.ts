import type { QueryDataBatchInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/query/batch' } as const

export const queryBatchCommand = defineCommand({
  path: ['query', 'batch'],
  summary: 'Execute a batch of structured CDP queries',
  sdkMethod: 'query.batch',
  route,
  commandClass: 'read',
  args: [],
  flags: [INPUT_FLAG],
  examples: [
    'brew-cli query batch --input \'{"queries":[{"id":"total","query":{"op":"count","target":"person"}}]}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation),
  run: cdpJsonRunner({
    call: ({ client, input, options }) =>
      client.query.batch(asSdkInput<QueryDataBatchInput>(input), options),
  }),
})
