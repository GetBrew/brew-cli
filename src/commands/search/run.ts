import type { SearchDataInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, INPUT_FLAG } from '../../lib/input'
import { CURSOR_FLAG, LIMIT_FLAG } from '../../lib/paginate'
import { cdpJsonRunner, prepareCdpJsonInput } from '../cdp/request'

const route = { method: 'POST', path: '/v1/search' } as const

const inputOptions = {
  stringKeys: ['query', 'target', 'searchMode', 'cursor'],
  intKeys: [{ key: 'limit', flag: '--limit' }],
  boolKeys: ['includeTotal'],
} as const

export const searchRunCommand = defineCommand({
  path: ['search', 'run'],
  summary: 'Run smart search across contacts and custom objects',
  sdkMethod: 'search.run',
  route,
  commandClass: 'read',
  args: [],
  flags: [
    INPUT_FLAG,
    { flag: '--query <text>', summary: 'Search text or smart query' },
    {
      flag: '--target <type>',
      summary: 'Target entity type (default contact)',
    },
    { flag: '--search-mode <mode>', summary: 'Matching mode: fuzzy | exact' },
    LIMIT_FLAG,
    CURSOR_FLAG,
    {
      flag: '--include-total',
      summary: 'Include total matched count in the response',
    },
  ],
  examples: [
    'brew-cli search run --query "acme" --target company',
    'brew-cli search run --input \'{"query":"jane@example.com","searchMode":"exact","limit":10}\'',
  ],
  prepareInput: (invocation) => prepareCdpJsonInput(invocation, inputOptions),
  run: cdpJsonRunner({
    inputOptions,
    call: ({ client, input, options }) =>
      client.search.run(asSdkInput<SearchDataInput>(input), options),
  }),
})
