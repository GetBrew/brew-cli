import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/objects/{objectType}' } as const
type Output =
  operations['upsertCdpObject']['responses'][200]['content']['application/json']
type Input =
  operations['upsertCdpObject']['requestBody']['content']['application/json']

const inputOptions = {
  stringKeys: ['recordId', 'sourceNamespace', 'sourceKey'],
} as const

export const objectsUpsertCommand = defineCommand({
  path: ['objects', 'upsert'],
  summary: 'Create or update a custom object record',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'write',
  args: [
    {
      name: 'objectType',
      summary: 'Custom object type key (for example company)',
      isRequired: true,
    },
  ],
  flags: [
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
    { flag: '--record-id <id>', summary: 'Custom object record identifier' },
    { flag: '--source-namespace <ns>', summary: 'External source namespace' },
    { flag: '--source-key <key>', summary: 'External source key' },
  ],
  examples: [
    'brew-cli objects upsert company --input \'{"recordId":"7b0c4c1e-6d1f-4a53-9d0e-0c5f5a1b2c3d","attributes":{"name":"Acme"}}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner<Output, Input>({ route, inputOptions }),
})
