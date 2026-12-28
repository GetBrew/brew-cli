import type { ListWebsiteTrackingEmailsInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput } from '../../lib/input'
import { ALL_FLAG, CURSOR_FLAG, LIMIT_FLAG } from '../../lib/paginate'
import { RUN_ID_ARG, trackingListRunner } from './request'

const route = {
  method: 'GET',
  path: '/v1/website-tracking/runs/{runId}/emails',
} as const

export const websiteTrackingEmailsCommand = defineCommand({
  path: ['website-tracking', 'emails'],
  summary: 'List the emails a run has captured',
  sdkMethod: 'websiteTracking.listEmails',
  route,
  commandClass: 'read',
  args: [RUN_ID_ARG],
  flags: [
    {
      flag: '--stage <stage>',
      summary: 'sequence | pre_validation | transactional',
    },
    LIMIT_FLAG,
    CURSOR_FLAG,
    ALL_FLAG,
  ],
  examples: ['brew-cli website-tracking emails wtr_123 --stage sequence'],
  run: trackingListRunner({
    call: (client, input) =>
      client.websiteTracking.listEmails(
        asSdkInput<ListWebsiteTrackingEmailsInput>(input)
      ),
    rowsKey: 'emails',
    filters: ['stage'],
  }),
})
