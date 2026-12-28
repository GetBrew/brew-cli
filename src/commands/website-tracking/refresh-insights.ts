import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG } from '../../lib/input'
import { RUN_ID_ARG, trackingActionRunner } from './request'

const route = {
  method: 'POST',
  path: '/v1/website-tracking/runs/{runId}/insights/refresh',
} as const

export const websiteTrackingRefreshInsightsCommand = defineCommand({
  path: ['website-tracking', 'refresh-insights'],
  summary: 'Synthesize fresh insights for a run (5 credits when dispatched)',
  sdkMethod: 'websiteTracking.refreshInsights',
  isCredited: true,
  route,
  commandClass: 'write',
  args: [RUN_ID_ARG],
  flags: [IDEMPOTENCY_FLAG],
  examples: ['brew-cli website-tracking refresh-insights wtr_123'],
  run: trackingActionRunner((client, input, options) =>
    client.websiteTracking.refreshInsights(input, options)
  ),
})
