import type { QueryDataInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/query' } as const

const inputOptions = {
  boolKeys: ['explain', 'dryRun'],
} as const

export const queryRunCommand = defineCommand({
  path: ['query', 'run'],
  summary: 'Execute a structured CDP query',
  sdkMethod: 'query.run',
  route,
  commandClass: 'read',
  args: [],
  flags: [
    INPUT_FLAG,
    { flag: '--explain', summary: 'Include query execution plan metadata' },
    { flag: '--dry-run', summary: 'Compile and validate without executing' },
  ],
  examples: [
    'brew-cli query run --input \'{"query":{"op":"count","target":"person"}}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner({
    inputOptions,
    call: ({ client, input, options }) =>
      client.query.run(asSdkInput<QueryDataInput>(input), options),
  }),
})
