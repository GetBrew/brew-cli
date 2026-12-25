import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { flagString } from '../../lib/input'
import { rawRequest } from '../../lib/raw-request'
import { requireFlagString } from '../cdp/request'

const route = { method: 'DELETE', path: '/v1/relationships' } as const
type Output =
  operations['deleteCdpRelationship']['responses'][200]['content']['application/json']

export const relationshipsDeleteCommand = defineCommand({
  path: ['relationships', 'delete'],
  summary: 'Delete a relationship edge between two records',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'destructive',
  args: [],
  flags: [
    { flag: '--relationship <name>', summary: 'Relationship type key' },
    { flag: '--from-type <type>', summary: 'Source object type' },
    { flag: '--from-id <id>', summary: 'Source record identifier' },
    { flag: '--to-type <type>', summary: 'Target object type' },
    { flag: '--to-id <id>', summary: 'Target record identifier' },
  ],
  examples: [
    'brew-cli relationships delete --relationship member_of --from-type contact --from-id a9546d0a-1f90-41f4-9290-760f5986b5f6 --to-type company --to-id 7b0c4c1e-6d1f-4a53-9d0e-0c5f5a1b2c3d --yes',
  ],
  confirmSummary: ({ flags }) =>
    `Delete ${flagString(flags.relationship) ?? 'relationship'} edge from ${flagString(flags.fromType) ?? ''}:${flagString(flags.fromId) ?? ''} to ${flagString(flags.toType) ?? ''}:${flagString(flags.toId) ?? ''}.`,
  run: async ({ ctx, flags }) => ({
    data: await rawRequest<Output>(ctx, {
      method: route.method,
      path: route.path,
      query: {
        relationship: requireFlagString(
          flags,
          'relationship',
          '--relationship'
        ),
        fromType: requireFlagString(flags, 'fromType', '--from-type'),
        fromId: requireFlagString(flags, 'fromId', '--from-id'),
        toType: requireFlagString(flags, 'toType', '--to-type'),
        toId: requireFlagString(flags, 'toId', '--to-id'),
      },
    }),
  }),
})
