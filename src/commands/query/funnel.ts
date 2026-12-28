import type { QueryFunnelInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/query/funnel' } as const

export const queryFunnelCommand = defineCommand({
  path: ['query', 'funnel'],
  summary: 'Run a multi-step CDP conversion funnel query',
  sdkMethod: 'query.funnel',
  route,
  commandClass: 'read',
  args: [],
  flags: [INPUT_FLAG],
  examples: [
    'brew-cli query funnel --input \'{"steps":[{"name":"Signup","eventKind":"user_signed_up"},{"name":"Purchase","eventKind":"purchase"}]}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation),
  run: cdpJsonRunner({
    call: ({ client, input, options }) =>
      client.query.funnel(asSdkInput<QueryFunnelInput>(input), options),
  }),
})
