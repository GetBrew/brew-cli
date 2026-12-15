import type { DeleteManyContactsInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { CliUsageError } from '../../lib/errors'
import {
  asSdkInput,
  IDEMPOTENCY_FLAG,
  INPUT_FLAG,
  mergeInput,
  readJsonFlag,
  requestOptions,
} from '../../lib/input'

export const contactsDeleteManyCommand = defineCommand({
  path: ['contacts', 'delete-many'],
  summary: 'Delete up to 1000 contacts by email',
  sdkMethod: 'contacts.deleteMany',
  route: { method: 'POST', path: '/v1/contacts/batch-delete' },
  commandClass: 'destructive',
  flags: [INPUT_FLAG, IDEMPOTENCY_FLAG],
  examples: [
    `brew-cli contacts delete-many --input '{"emails":["a@x.com","b@x.com"]}' --yes`,
    'cat emails.json | brew-cli contacts delete-many --input - --yes',
  ],
  confirmSummary: ({ input }) => {
    const count = Array.isArray(input?.emails) ? input.emails.length : undefined
    return count === undefined
      ? 'Delete the contacts listed in --input. This cannot be undone.'
      : `Delete ${count} contact(s). This cannot be undone.`
  },
  prepareInput: async ({ ctx, flags }) => {
    const base = await readJsonFlag(ctx, flags.input, '--input')
    if (base === undefined) {
      throw new CliUsageError('--input is required (JSON or - for stdin).')
    }
    const input = Array.isArray(base) ? { emails: base } : base
    return mergeInput(input, {})
  },
  run: async ({ ctx, flags, input }) => {
    const result = await ctx
      .client()
      .contacts.deleteMany(
        asSdkInput<DeleteManyContactsInput>(input),
        requestOptions(flags)
      )
    return { data: result }
  },
})
