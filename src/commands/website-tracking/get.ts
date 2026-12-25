import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { flagString } from '../../lib/input'
import { rawRequest } from '../../lib/raw-request'
import { resolveRoutePath } from '../cdp/request'
import { RUN_ID_ARG } from './request'

const route = {
  method: 'GET',
  path: '/v1/website-tracking/runs/{runId}',
} as const
type Output =
  operations['getWebsiteTrackingRun']['responses'][200]['content']['application/json']

export const websiteTrackingGetCommand = defineCommand({
  path: ['website-tracking', 'get'],
  summary: 'Read one website tracking run',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'read',
  args: [RUN_ID_ARG],
  flags: [
    {
      flag: '--include <tokens>',
      summary:
        'Comma-separated: artifacts, timeline, insights, opportunities, emails (default all)',
    },
  ],
  examples: ['brew-cli website-tracking get wtr_123 --include insights,emails'],
  run: async ({ ctx, args, flags }) => {
    const data = await rawRequest<Output>(ctx, {
      method: route.method,
      path: resolveRoutePath(route.path, args),
      query: { include: flagString(flags.include) },
    })
    return { data }
  },
})
