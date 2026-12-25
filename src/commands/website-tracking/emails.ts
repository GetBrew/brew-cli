import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { ALL_FLAG, CURSOR_FLAG, LIMIT_FLAG } from '../../lib/paginate'
import { RUN_ID_ARG, trackingListRunner } from './request'

const route = {
  method: 'GET',
  path: '/v1/website-tracking/runs/{runId}/emails',
} as const
type Output =
  operations['listWebsiteTrackingEmails']['responses'][200]['content']['application/json']

export const websiteTrackingEmailsCommand = defineCommand({
  path: ['website-tracking', 'emails'],
  summary: 'List the emails a run has captured',
  sdkMethod: null,
  isRawTransport: true,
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
  run: trackingListRunner<'emails', Output>({
    route,
    rowsKey: 'emails',
    filters: ['stage'],
  }),
})
