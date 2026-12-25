import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG } from '../../lib/input'
import { RUN_ID_ARG, trackingActionRunner } from './request'

const route = {
  method: 'POST',
  path: '/v1/website-tracking/runs/{runId}/cancel',
} as const
type Output =
  operations['cancelWebsiteTrackingRun']['responses'][200]['content']['application/json']

export const websiteTrackingCancelCommand = defineCommand({
  path: ['website-tracking', 'cancel'],
  summary: 'Cancel a queued or running website tracking run',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'destructive',
  args: [RUN_ID_ARG],
  flags: [IDEMPOTENCY_FLAG],
  examples: ['brew-cli website-tracking cancel wtr_123 --yes'],
  confirmSummary: ({ args }) =>
    `Cancel website tracking run ${args.runId ?? ''}.`,
  run: trackingActionRunner<Output>(route),
})
