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
    'brew-cli relationships upsert --relationship member_of --from-type contact --from-id a9546d0a-1f90-41f4-9290-760f5986b5f6 --to-type company --to-id 7b0c4c1e-6d1f-4a53-9d0e-0c5f5a1b2c3d',
    'brew-cli relationships upsert --input \'{"relationship":"member_of","fromType":"contact","fromId":"a9546d0a-1f90-41f4-9290-760f5986b5f6","toType":"company","toId":"7b0c4c1e-6d1f-4a53-9d0e-0c5f5a1b2c3d","properties":{"role":"owner"}}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner<Output, Input>({ route, inputOptions }),
})
