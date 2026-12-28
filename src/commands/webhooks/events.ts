import type { WebhookEventsInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput } from '../../lib/input'
import { CURSOR_FLAG, LIMIT_FLAG } from '../../lib/paginate'
import { webhookRunner } from './request'

const route = {
  method: 'GET',
  path: '/v1/webhooks/{webhookId}/events',
} as const

export const webhooksEventsCommand = defineCommand({
  path: ['webhooks', 'events'],
  summary: 'List delivery history and payloads for a webhook endpoint',
  sdkMethod: 'webhooks.events',
  route,
  commandClass: 'read',
  args: [
    { name: 'webhookId', summary: 'Webhook endpoint ID', isRequired: true },
  ],
  flags: [LIMIT_FLAG, CURSOR_FLAG],
  examples: ['brew-cli webhooks events ep_example'],
  run: webhookRunner(({ client, args, page }) =>
    client.webhooks.events(
      asSdkInput<WebhookEventsInput>({ ...page, webhookId: args.webhookId })
    )
  ),
})
