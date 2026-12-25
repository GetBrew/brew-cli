import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/collect/group' } as const
type Output =
  operations['collectGroup']['responses'][200]['content']['application/json']
type Input =
  operations['collectGroup']['requestBody']['content']['application/json']

const inputOptions = {
  stringKeys: ['groupId', 'objectType', 'email', 'userId', 'anonymousId'],
} as const

export const collectGroupCommand = defineCommand({
  path: ['collect', 'group'],
  summary: 'Associate a contact with a custom object group',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'write',
  args: [],
  flags: [
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
    { flag: '--group-id <id>', summary: 'Group record identifier' },
    { flag: '--object-type <type>', summary: 'Target object type' },
    { flag: '--email <email>', summary: 'Contact email address' },
    { flag: '--user-id <id>', summary: 'External user identifier' },
    { flag: '--anonymous-id <id>', summary: 'Anonymous identifier' },
  ],
  examples: [
    'brew-cli collect group --group-id co_1 --object-type company --email jane@example.com',
    'brew-cli collect group --input \'{"groupId":"co_1","objectType":"company","email":"jane@example.com","traits":{"name":"Acme"}}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner<Output, Input>({ route, inputOptions }),
})
