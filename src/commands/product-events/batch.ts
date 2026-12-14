import type { ProductEventBatchInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, INPUT_FLAG, requestOptions } from '../../lib/input'
import { productEventInput, validateBatch } from './request'

export const productEventsBatchCommand = defineCommand({
  path: ['product-events', 'batch'],
  summary: 'Record 1 to 100 product events and inspect per-event results',
  sdkMethod: 'productEvents.trackBatch',
  route: { method: 'POST', path: '/v1/product-events/batch' },
  commandClass: 'write',
  flags: [INPUT_FLAG, IDEMPOTENCY_FLAG],
  examples: [
    'brew-cli product-events batch --input \'{"events":[{"event":"trial_started","userId":"user_1"}]}\'',
  ],
  run: async (invocation) => {
    const input = await productEventInput<ProductEventBatchInput>(
      invocation,
      [],
      validateBatch
    )
    const data = await invocation.ctx
      .client()
      .productEvents.trackBatch(input, requestOptions(invocation.flags))
    return { data }
  },
})
