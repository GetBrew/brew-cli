import type { GetWebsiteTrackingInsightsInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, flagInt } from '../../lib/input'
import { RUN_ID_ARG } from './request'

const route = {
  method: 'GET',
  path: '/v1/website-tracking/runs/{runId}/insights',
} as const

export const websiteTrackingInsightsCommand = defineCommand({
  path: ['website-tracking', 'insights'],
  summary: 'Read the insights synthesized from a run',
  sdkMethod: 'websiteTracking.getInsights',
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
  run: async ({ ctx, args, flags }) => ({
    data: await ctx.client().websiteTracking.getInsights(
      asSdkInput<GetWebsiteTrackingInsightsInput>({
        runId: args.runId,
        version: flagInt(flags.snapshotVersion, '--snapshot-version'),
      })
    ),
  }),
})
