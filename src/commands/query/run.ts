import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/query' } as const
type Output =
  operations['queryCdpData']['responses'][200]['content']['application/json']
type Input =
  operations['queryCdpData']['requestBody']['content']['application/json']

const inputOptions = {
  boolKeys: ['explain', 'dryRun'],
} as const

export const queryRunCommand = defineCommand({
  path: ['query', 'run'],
  summary: 'Execute a structured CDP query',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'read',
  args: [],
  flags: [
    INPUT_FLAG,
    { flag: '--explain', summary: 'Include query execution plan metadata' },
    { flag: '--dry-run', summary: 'Compile and validate without executing' },
  ],
  examples: [
    'brew-cli query run --input \'{"query":{"mode":"count","target":"contact"}}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner<Output, Input>({
    route,
    inputOptions,
    idempotency: 'none',
  }),
})
