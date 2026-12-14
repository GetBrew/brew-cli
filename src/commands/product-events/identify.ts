import type { ProductEventIdentifyInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, INPUT_FLAG, requestOptions } from '../../lib/input'
import {
  ANONYMOUS_ID_FLAG,
  productEventInput,
  requiredFields,
  USER_ID_FLAG,
} from './request'

export const productEventsIdentifyCommand = defineCommand({
  path: ['product-events', 'identify'],
  summary: 'Identify a verified product user with optional profile traits',
  sdkMethod: 'productEvents.identify',
  route: { method: 'POST', path: '/v1/product-events/identify' },
  commandClass: 'write',
  flags: [
    USER_ID_FLAG,
    ANONYMOUS_ID_FLAG,
    { flag: '--email <address>', summary: 'Verified email address' },
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
  ],
  examples: [
    'brew-cli product-events identify --user-id user_1 --anonymous-id anon_1',
    'brew-cli product-events identify --input \'{"userId":"user_1","traits":{"plan":"Pro"}}\'',
  ],
  run: async (invocation) => {
    const input = await productEventInput<ProductEventIdentifyInput>(
      invocation,
      ['userId', 'anonymousId', 'email'],
      requiredFields('userId')
    )
    const data = await invocation.ctx
      .client()
      .productEvents.identify(input, requestOptions(invocation.flags))
    return { data }
  },
})
