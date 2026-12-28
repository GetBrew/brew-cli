import type { ListWebsiteTrackingArtifactsInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput } from '../../lib/input'
import { ALL_FLAG, CURSOR_FLAG, LIMIT_FLAG } from '../../lib/paginate'
import { RUN_ID_ARG, trackingListRunner } from './request'

const route = {
  method: 'GET',
  path: '/v1/website-tracking/runs/{runId}/artifacts',
} as const

export const websiteTrackingArtifactsCommand = defineCommand({
  path: ['website-tracking', 'artifacts'],
  summary: 'List screenshots, recordings and DOM snapshots from a run',
  sdkMethod: 'websiteTracking.listArtifacts',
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
  run: trackingListRunner({
    call: (client, input) =>
      client.websiteTracking.listArtifacts(
        asSdkInput<ListWebsiteTrackingArtifactsInput>(input)
      ),
    rowsKey: 'artifacts',
    filters: ['stage', 'kind'],
  }),
})
