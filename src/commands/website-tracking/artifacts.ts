import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { ALL_FLAG, CURSOR_FLAG, LIMIT_FLAG } from '../../lib/paginate'
import { RUN_ID_ARG, trackingListRunner } from './request'

const route = {
  method: 'GET',
  path: '/v1/website-tracking/runs/{runId}/artifacts',
} as const
type Output =
  operations['listWebsiteTrackingArtifacts']['responses'][200]['content']['application/json']

export const websiteTrackingArtifactsCommand = defineCommand({
  path: ['website-tracking', 'artifacts'],
  summary: 'List screenshots, recordings and DOM snapshots from a run',
  sdkMethod: null,
  isRawTransport: true,
  route,
  commandClass: 'read',
  args: [RUN_ID_ARG],
  flags: [
    {
      flag: '--stage <stage>',
      summary:
        'Only one capture stage (for example pricing, signup or onboarding)',
    },
    { flag: '--kind <kind>', summary: 'screenshot | recording | dom_snapshot' },
    LIMIT_FLAG,
    CURSOR_FLAG,
    ALL_FLAG,
  ],
  examples: ['brew-cli website-tracking artifacts wtr_123 --kind screenshot'],
  run: trackingListRunner<'artifacts', Output>({
    route,
    rowsKey: 'artifacts',
    filters: ['stage', 'kind'],
  }),
})
