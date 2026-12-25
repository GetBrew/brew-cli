import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/collect/track' } as const
type Output =
  operations['collectTrack']['responses'][202]['content']['application/json']
type Input =
  operations['collectTrack']['requestBody']['content']['application/json']

const inputOptions = {
  stringKeys: ['event', 'email', 'userId', 'anonymousId'],
} as const

export const collectTrackCommand = defineCommand({
  path: ['collect', 'track'],
  summary: 'Track a CDP event for a contact',
  sdkMethod: null,
  isRawTransport: true,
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
  run: cdpJsonRunner<Output, Input>({ route, inputOptions }),
})
