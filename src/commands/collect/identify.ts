import type { CollectIdentifyInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/collect/identify' } as const

const inputOptions = {
  stringKeys: ['email', 'userId', 'anonymousId'],
} as const

export const collectIdentifyCommand = defineCommand({
  path: ['collect', 'identify'],
  summary: 'Identify a contact and update their profile traits',
  sdkMethod: 'collect.identify',
  route,
  commandClass: 'write',
  args: [],
  flags: [
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
    { flag: '--email <email>', summary: 'Contact email address' },
    { flag: '--user-id <id>', summary: 'External user identifier' },
    { flag: '--anonymous-id <id>', summary: 'Anonymous identifier' },
  ],
  examples: [
    'brew-cli collect identify --email jane@example.com --user-id usr_1',
    'brew-cli collect identify --input \'{"email":"jane@example.com","traits":{"plan":"pro"}}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner({
    inputOptions,
    call: ({ client, input, options }) =>
      client.collect.identify(asSdkInput<CollectIdentifyInput>(input), options),
  }),
})
