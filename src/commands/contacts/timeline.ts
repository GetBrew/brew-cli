import type { GetContactTimelineInput } from '@brew.new/sdk'
import { defineCommand } from '../../lib/define-command'
import { asSdkInput, flagInt, flagString } from '../../lib/input'

const route = { method: 'GET', path: '/v1/contacts/{email}/timeline' } as const

export const contactsTimelineCommand = defineCommand({
  path: ['contacts', 'timeline'],
  summary: 'Read a contact profile with chronological CDP events and recency',
  sdkMethod: 'contacts.timeline',
  route,
  commandClass: 'read',
  args: [
    {
      name: 'email',
      summary: 'Contact email address',
      isRequired: true,
    },
  ],
  flags: [
    {
      flag: '--event-kinds <kinds>',
      summary: 'Comma-separated event kinds to filter',
    },
    {
      flag: '--engagement <mode>',
      summary: 'Engagement filter: countable | all',
    },
    {
      flag: '--include-recency-for <kinds>',
      summary: 'Comma-separated event kinds to include recency metadata for',
    },
    {
      flag: '--from <iso>',
      summary: 'Lower ISO-8601 timestamp bound',
    },
    {
      flag: '--to <iso>',
      summary: 'Upper ISO-8601 timestamp bound',
    },
    {
      flag: '--limit <n>',
      summary: 'Maximum timeline events to return',
    },
  ],
  examples: [
    'brew-cli contacts timeline jane@example.com',
    'brew-cli contacts timeline jane@example.com --event-kinds purchase,email_opened --limit 25',
  ],
  run: async ({ ctx, args, flags }) => ({
    data: await ctx.client().contacts.timeline(
      asSdkInput<GetContactTimelineInput>({
        email: args.email,
        eventKinds: flagString(flags.eventKinds),
        engagement: flagString(flags.engagement),
        includeRecencyFor: flagString(flags.includeRecencyFor),
        from: flagString(flags.from),
        to: flagString(flags.to),
        limit: flagInt(flags.limit, '--limit'),
      })
    ),
  }),
})
