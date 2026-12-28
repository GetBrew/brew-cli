import type { ListWebsiteTrackingRunsInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput } from '../../lib/input'
import { ALL_FLAG, CURSOR_FLAG, LIMIT_FLAG } from '../../lib/paginate'
import { trackingListRunner } from './request'

const route = { method: 'GET', path: '/v1/website-tracking/runs' } as const

export const websiteTrackingListCommand = defineCommand({
  path: ['website-tracking', 'list'],
  summary: 'List website tracking runs, newest first',
  sdkMethod: 'websiteTracking.listRuns',
  route,
  commandClass: 'read',
  args: [],
  flags: [
    {
      flag: '--preset <preset>',
      summary: 'newsletter | signup | platform_insights | public_audit',
    },
    {
      flag: '--outcome <outcome>',
      summary: 'pending | running | succeeded | failed | cancelled',
    },
    {
      flag: '--collection-state <state>',
      summary: 'provisioned | active | paused | quarantined | ended',
    },
    { flag: '--domain <domain>', summary: 'Only runs for this domain' },
    LIMIT_FLAG,
    CURSOR_FLAG,
    ALL_FLAG,
  ],
  examples: ['brew-cli website-tracking list --outcome failed --limit 20'],
  run: trackingListRunner({
    call: (client, input) =>
      client.websiteTracking.listRuns(
        asSdkInput<ListWebsiteTrackingRunsInput>(input)
      ),
    rowsKey: 'runs',
    filters: ['preset', 'outcome', 'collectionState', 'domain'],
  }),
})
