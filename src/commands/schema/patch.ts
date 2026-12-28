import type { PatchSchemaInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'PATCH', path: '/v1/schema' } as const

const inputOptions = {
  stringKeys: ['brandTimeZone'],
  nonNegativeIntKeys: [
    { key: 'expectedGeneration', flag: '--expected-generation' },
  ],
} as const

export const schemaPatchCommand = defineCommand({
  path: ['schema', 'patch'],
  summary: 'Patch the brand CDP schema catalog',
  sdkMethod: 'schema.patch',
  route,
  commandClass: 'write',
  args: [],
  flags: [
    INPUT_FLAG,
    {
      flag: '--expected-generation <n>',
      summary: 'Expected schema generation for optimistic concurrency',
    },
    {
      flag: '--brand-time-zone <tz>',
      summary: 'IANA brand timezone identifier (for example America/New_York)',
    },
  ],
  examples: [
    'brew-cli schema patch --expected-generation 1 --brand-time-zone America/New_York',
    'brew-cli schema patch --input \'{"expectedGeneration":1,"upsertObjectTypes":[{"key":"company","label":"Company"}]}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner({
    inputOptions,
    call: ({ client, input, options }) =>
      client.schema.patch(asSdkInput<PatchSchemaInput>(input), options),
  }),
})
