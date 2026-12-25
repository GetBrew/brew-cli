import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { CliUsageError } from '../../lib/errors'
import { flagString, IDEMPOTENCY_FLAG, requestOptions } from '../../lib/input'
import { rawRequest } from '../../lib/raw-request'
import { resolveRoutePath } from '../cdp/request'
import { RUN_ID_ARG } from './request'

const route = {
  method: 'POST',
  path: '/v1/website-tracking/runs/{runId}/collection',
} as const
type Output =
  operations['setWebsiteTrackingCollection']['responses'][200]['content']['application/json']
type Input =
  operations['setWebsiteTrackingCollection']['requestBody']['content']['application/json']

const COLLECTION_STATES: ReadonlyArray<Input['collectionState']> = [
  'active',
  'paused',
  'ended',
]

export const websiteTrackingSetCollectionCommand = defineCommand({
  path: ['website-tracking', 'set-collection'],
  summary: 'Resume, pause or permanently end email collection for a run',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'destructive',
  args: [RUN_ID_ARG],
  flags: [
    {
      flag: '--collection-state <state>',
      summary: 'active | paused | ended (ended is permanent)',
    },
    IDEMPOTENCY_FLAG,
  ],
  examples: [
    'brew-cli website-tracking set-collection wtr_123 --collection-state paused',
  ],
  confirmSummary: ({ args, flags }) =>
    flagString(flags.collectionState) === 'ended'
      ? `Permanently end email collection for website tracking run ${args.runId ?? ''}.`
      : undefined,
  run: async ({ ctx, args, flags }) => {
    const requested = flagString(flags.collectionState)
    const collectionState = COLLECTION_STATES.find(
      (state) => state === requested
    )
    if (collectionState === undefined) {
      throw new CliUsageError(
        '--collection-state must be active, paused or ended.'
      )
    }
    const body: Input = { collectionState }
    return {
      data: await rawRequest<Output>(ctx, {
        method: route.method,
        path: resolveRoutePath(route.path, args),
        body,
        ...requestOptions(flags),
      }),
    }
  },
})
