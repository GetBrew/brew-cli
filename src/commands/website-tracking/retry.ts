import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG } from '../../lib/input'
import { RUN_ID_ARG, trackingActionRunner } from './request'

const route = {
  method: 'POST',
  path: '/v1/website-tracking/runs/{runId}/retry',
} as const
type Output =
  operations['retryWebsiteTrackingRun']['responses'][200]['content']['application/json']

export const websiteTrackingRetryCommand = defineCommand({
  path: ['website-tracking', 'retry'],
  summary: 'Queue another attempt for a failed or cancelled run',
  sdkMethod: null,
  isRawTransport: true,
  isCredited: true,
  route,
  commandClass: 'write',
  args: [RUN_ID_ARG],
  flags: [IDEMPOTENCY_FLAG],
  examples: ['brew-cli website-tracking retry wtr_123'],
  run: trackingActionRunner<Output>(route),
})
