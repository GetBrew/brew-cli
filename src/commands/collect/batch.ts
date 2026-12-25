import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/collect/batch' } as const
type Output =
  operations['collectBatch']['responses'][200]['content']['application/json']
type Input =
  operations['collectBatch']['requestBody']['content']['application/json']

export const collectBatchCommand = defineCommand({
  path: ['collect', 'batch'],
  summary: 'Ingest a batch of identify, track, group, and alias CDP calls',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'write',
  args: [],
  flags: [INPUT_FLAG, IDEMPOTENCY_FLAG],
  examples: [
    'brew-cli collect batch --input \'{"batch":[{"type":"track","event":"page_viewed","email":"jane@example.com"}]}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation),
  run: cdpJsonRunner<Output, Input>({ route }),
})
