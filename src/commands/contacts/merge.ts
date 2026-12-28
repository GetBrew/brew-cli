import type { MergeContactsInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/contacts/merge' } as const

export const contactsMergeCommand = defineCommand({
  path: ['contacts', 'merge'],
  summary: 'Merge a source contact into a target contact',
  sdkMethod: 'contacts.merge',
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
  run: cdpJsonRunner({
    call: ({ client, input, options }) =>
      client.contacts.merge(asSdkInput<MergeContactsInput>(input), options),
  }),
})
