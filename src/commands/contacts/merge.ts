import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/contacts/merge' } as const
type Output =
  operations['mergeCdpContacts']['responses'][200]['content']['application/json']
type Input =
  operations['mergeCdpContacts']['requestBody']['content']['application/json']

export const contactsMergeCommand = defineCommand({
  path: ['contacts', 'merge'],
  summary: 'Merge a source contact into a target contact',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'destructive',
  args: [],
  flags: [INPUT_FLAG, IDEMPOTENCY_FLAG],
  examples: [
    'brew-cli contacts merge --input \'{"source":{"email":"old@example.com"},"target":{"email":"jane@example.com"}}\' --yes',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation),
  confirmSummary: () =>
    'Merge the source contact into the target contact. This permanently absorbs the source identity.',
  run: cdpJsonRunner<Output, Input>({ route }),
})
