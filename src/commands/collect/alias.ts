import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/collect/alias' } as const
type Output =
  operations['collectAlias']['responses'][200]['content']['application/json']
type Input =
  operations['collectAlias']['requestBody']['content']['application/json']

const inputOptions = {
  stringKeys: ['previousId', 'userId', 'email'],
} as const

export const collectAliasCommand = defineCommand({
  path: ['collect', 'alias'],
  summary: 'Alias a previous anonymous or external identity onto a contact',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'write',
  args: [],
  flags: [
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
    {
      flag: '--previous-id <id>',
      summary: 'Previous anonymous or external ID',
    },
    { flag: '--user-id <id>', summary: 'Target external user identifier' },
    { flag: '--email <email>', summary: 'Target contact email address' },
  ],
  examples: [
    'brew-cli collect alias --previous-id anon_1 --user-id usr_1',
    'brew-cli collect alias --input \'{"previousId":"anon_1","email":"jane@example.com"}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner<Output, Input>({ route, inputOptions }),
})
