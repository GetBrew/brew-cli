import type { ProductEventIdentityTokenInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { INPUT_FLAG } from '../../lib/input'
import {
  ANONYMOUS_ID_FLAG,
  productEventInput,
  requiredFields,
  SESSION_ID_FLAG,
  USER_ID_FLAG,
} from './request'

const fields = ['userId', 'anonymousId', 'sessionId', 'clientId'] as const
export const productEventsIdentityTokenCommand = defineCommand({
  path: ['product-events', 'identity-token'],
  summary:
    'Issue a short-lived browser token for a verified user and session (single attempt, no replay)',
  sdkMethod: 'productEvents.createIdentityToken',
  route: { method: 'POST', path: '/v1/product-events/identity-token' },
  commandClass: 'write',
  flags: [
    USER_ID_FLAG,
    ANONYMOUS_ID_FLAG,
    SESSION_ID_FLAG,
    { flag: '--client-id <id>', summary: 'Public analytics client ID' },
    INPUT_FLAG,
  ],
  examples: [
    'brew-cli product-events identity-token --user-id user_1 --anonymous-id anon_1 --session-id session_1 --client-id brew_client_0123456789abcdef0123456789abcdef',
  ],
  run: async (invocation) => {
    const input = await productEventInput<ProductEventIdentityTokenInput>(
      invocation,
      fields,
      requiredFields(...fields)
    )
    const data = await invocation.ctx
      .client()
      .productEvents.createIdentityToken(input)
    return { data }
  },
})
