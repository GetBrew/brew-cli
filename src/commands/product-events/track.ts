import type { ProductEventTrackInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, INPUT_FLAG, requestOptions } from '../../lib/input'
import {
  ANONYMOUS_ID_FLAG,
  productEventInput,
  SESSION_ID_FLAG,
  USER_ID_FLAG,
  validateEvent,
} from './request'

export const productEventsTrackCommand = defineCommand({
  path: ['product-events', 'track'],
  summary:
    'Record one product event with a user or anonymous ID using a server key with product_events permission',
  sdkMethod: 'productEvents.track',
  route: { method: 'POST', path: '/v1/product-events' },
  commandClass: 'write',
  flags: [
    USER_ID_FLAG,
    ANONYMOUS_ID_FLAG,
    SESSION_ID_FLAG,
    { flag: '--event <name>', summary: 'Product event name' },
    { flag: '--event-id <id>', summary: 'Stable event ID for deduplication' },
    {
      flag: '--occurred-at <time>',
      summary: 'ISO 8601 timestamp with time zone',
    },
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
  ],
  examples: [
    'brew-cli product-events track --event trial_started --event-id trial_123 --anonymous-id visitor_42 --json',
    'brew-cli product-events track --input \'{"event":"trial_started","userId":"user_1","properties":{"plan":"Pro"}}\'',
  ],
  run: async (invocation) => {
    const input = await productEventInput<ProductEventTrackInput>(
      invocation,
      ['userId', 'anonymousId', 'sessionId', 'event', 'eventId', 'occurredAt'],
      validateEvent
    )
    const data = await invocation.ctx
      .client()
      .productEvents.track(input, requestOptions(invocation.flags))
    return { data }
  },
})
