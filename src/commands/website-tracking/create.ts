import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { IDEMPOTENCY_FLAG, INPUT_FLAG } from '../../lib/input'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/website-tracking/runs' } as const
type Output =
  operations['createWebsiteTrackingRun']['responses'][200]['content']['application/json']
type Input =
  operations['createWebsiteTrackingRun']['requestBody']['content']['application/json']

const inputOptions = { stringKeys: ['url', 'preset', 'name'] } as const

export const websiteTrackingCreateCommand = defineCommand({
  path: ['website-tracking', 'create'],
  summary:
    'Start website inspection, signup or newsletter tracking (15 credits per new target)',
  sdkMethod: null,
  isRawTransport: true,
  isCredited: true,
  route,
  commandClass: 'write',
  args: [],
  flags: [
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
    { flag: '--url <url>', summary: 'Website to track' },
    {
      flag: '--preset <preset>',
      summary:
        'newsletter | signup | platform_insights | public_audit (default platform_insights)',
    },
    { flag: '--name <name>', summary: 'Name for the submission' },
  ],
  examples: [
    'brew-cli website-tracking create --url https://example.com --preset newsletter',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner<Output, Input>({ route, inputOptions }),
})
