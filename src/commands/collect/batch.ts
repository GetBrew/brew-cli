import type { CollectBatchInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/collect/batch' } as const

export const collectBatchCommand = defineCommand({
  path: ['collect', 'batch'],
  summary: 'Ingest a batch of identify, track, group, and alias CDP calls',
  sdkMethod: 'collect.batch',
  route,
  commandClass: 'write',
  args: [],
  flags: [INPUT_FLAG, IDEMPOTENCY_FLAG],
  examples: [
    'brew-cli collect batch --input \'{"batch":[{"type":"track","event":"page_viewed","email":"jane@example.com"}]}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation),
  run: cdpJsonRunner({
    call: ({ client, input, options }) =>
      client.collect.batch(asSdkInput<CollectBatchInput>(input), options),
  }),
})
