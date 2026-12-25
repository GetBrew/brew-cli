import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { flagInt } from '../../lib/input'
import { rawRequest } from '../../lib/raw-request'
import { resolveRoutePath } from '../cdp/request'
import { RUN_ID_ARG } from './request'

const route = {
  method: 'GET',
  path: '/v1/website-tracking/runs/{runId}/insights',
} as const
type Output =
  operations['getWebsiteTrackingInsights']['responses'][200]['content']['application/json']

export const websiteTrackingInsightsCommand = defineCommand({
  path: ['website-tracking', 'insights'],
  summary: 'Read the insights synthesized from a run',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'read',
  args: [RUN_ID_ARG],
  flags: [
    {
      flag: '--snapshot-version <n>',
      summary: 'Read one insights version instead of the latest',
    },
  ],
  examples: ['brew-cli website-tracking insights wtr_123'],
  run: async ({ ctx, args, flags }) => {
    const version = flagInt(flags.snapshotVersion, '--snapshot-version')
    const data = await rawRequest<Output>(ctx, {
      method: route.method,
      path: resolveRoutePath(route.path, args),
      query: { version: version === undefined ? undefined : String(version) },
    })
    return { data }
  },
})
