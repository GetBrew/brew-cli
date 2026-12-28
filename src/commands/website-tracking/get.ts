import type { GetWebsiteTrackingRunInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, flagString } from '../../lib/input'
import { RUN_ID_ARG } from './request'

const route = {
  method: 'GET',
  path: '/v1/website-tracking/runs/{runId}',
} as const

export const websiteTrackingGetCommand = defineCommand({
  path: ['website-tracking', 'get'],
  summary: 'Read one website tracking run',
  sdkMethod: 'websiteTracking.getRun',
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
  run: async ({ ctx, args, flags }) => ({
    data: await ctx.client().websiteTracking.getRun(
      asSdkInput<GetWebsiteTrackingRunInput>({
        runId: args.runId,
        include: flagString(flags.include),
      })
    ),
  }),
})
