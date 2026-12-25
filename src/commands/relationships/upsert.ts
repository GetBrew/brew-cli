import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/relationships' } as const
type Output =
  operations['upsertCdpRelationship']['responses'][200]['content']['application/json']
type Input =
  operations['upsertCdpRelationship']['requestBody']['content']['application/json']

const inputOptions = {
  stringKeys: ['relationship', 'fromType', 'fromId', 'toType', 'toId'],
} as const

export const relationshipsUpsertCommand = defineCommand({
  path: ['relationships', 'upsert'],
  summary: 'Create or update a relationship edge between two records',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'write',
  args: [],
  flags: [
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
    { flag: '--relationship <name>', summary: 'Relationship type key' },
    { flag: '--from-type <type>', summary: 'Source object type' },
    { flag: '--from-id <id>', summary: 'Source record identifier' },
    { flag: '--to-type <type>', summary: 'Target object type' },
    { flag: '--to-id <id>', summary: 'Target record identifier' },
  ],
  examples: [
    'brew-cli relationships upsert --relationship member_of --from-type contact --from-id con_1 --to-type company --to-id co_1',
    'brew-cli relationships upsert --input \'{"relationship":"member_of","fromType":"contact","fromId":"con_1","toType":"company","toId":"co_1","properties":{"role":"owner"}}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner<Output, Input>({ route, inputOptions }),
})
