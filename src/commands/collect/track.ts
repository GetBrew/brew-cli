import type { CollectTrackInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/collect/track' } as const

const inputOptions = {
  stringKeys: ['event', 'email', 'userId', 'anonymousId'],
} as const

export const collectTrackCommand = defineCommand({
  path: ['collect', 'track'],
  summary: 'Track a CDP event for a contact',
  sdkMethod: 'collect.track',
  route,
  commandClass: 'write',
  args: [],
  flags: [
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
    { flag: '--event <name>', summary: 'Event name' },
    { flag: '--email <email>', summary: 'Contact email address' },
    { flag: '--user-id <id>', summary: 'External user identifier' },
    { flag: '--anonymous-id <id>', summary: 'Anonymous identifier' },
  ],
  examples: [
    'brew-cli collect track --event checkout_completed --email jane@example.com',
    'brew-cli collect track --input \'{"event":"checkout_completed","email":"jane@example.com","properties":{"total":99}}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner({
    inputOptions,
    call: ({ client, input, options }) =>
      client.collect.track(asSdkInput<CollectTrackInput>(input), options),
  }),
})
