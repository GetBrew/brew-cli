import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, requestOptions } from '../../lib/input'
import { rawRequest } from '../../lib/raw-request'
import { resolveRoutePath } from '../cdp/request'

const route = { method: 'POST', path: '/v1/contacts/{email}/erase' } as const
type Output =
  operations['eraseCdpContact']['responses'][200]['content']['application/json']

export const contactsEraseCommand = defineCommand({
  path: ['contacts', 'erase'],
  summary: 'Permanently erase a contact and redact their CDP history',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'destructive',
  args: [
    {
      name: 'email',
      summary: 'Email address of the contact to erase',
      isRequired: true,
    },
  ],
  flags: [IDEMPOTENCY_FLAG],
  examples: ['brew-cli contacts erase jane@example.com --yes'],
  confirmSummary: ({ args }) =>
    `Permanently erase contact ${args.email ?? ''} and redact their CDP events. This cannot be undone.`,
  run: async ({ ctx, args, flags }) => ({
    data: await rawRequest<Output>(ctx, {
      method: route.method,
      path: resolveRoutePath(route.path, args),
      ...requestOptions(flags),
    }),
  }),
})
