import type { operations } from '../../generated/openapi-types'
import { defineCommand } from '../../lib/define-command'
import { CliUsageError } from '../../lib/errors'
import {
  asSdkInput,
  flagInt,
  flagString,
  IDEMPOTENCY_FLAG,
  INPUT_FLAG,
  mergeInput,
  readJsonFlag,
  readTextFlag,
  requestOptions,
} from '../../lib/input'
import { ANIMATION_DEFAULT_TIMEOUT_MS } from '../../lib/long-running'
import { rawRequest } from '../../lib/raw-request'

type Input = NonNullable<
  operations['createAnimation']['requestBody']
>['content']['application/json']
type Output =
  operations['createAnimation']['responses'][200]['content']['application/json']

export const contentAnimationCommand = defineCommand({
  path: ['content', 'animation'],
  summary: 'Render an Anime.js scene to a hosted on-brand GIF or MP4',
  sdkMethod: null,
  isRawTransport: true,
  route: { method: 'POST', path: '/v1/content/animation' },
  commandClass: 'write',
  defaultTimeoutMs: ANIMATION_DEFAULT_TIMEOUT_MS,
  isCredited: true,
  flags: [
    { flag: '--title <text>', summary: 'Name for the animation' },
    {
      flag: '--format <format>',
      summary: 'email (GIF) | square | story | landscape (MP4)',
    },
    {
      flag: '--html <path>',
      summary: 'HTML file for the scene, or - for stdin',
    },
    { flag: '--css <path>', summary: 'CSS file for the scene' },
    {
      flag: '--script <path>',
      summary: 'ES module whose default export builds the timeline',
    },
    { flag: '--height <n>', summary: 'Frame height in pixels' },
    { flag: '--fps <n>', summary: 'Frames per second, 10-30 (default 25)' },
    { flag: '--seed <n>', summary: 'Seed for random() (default 1)' },
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
  ],
  examples: [
    'brew-cli content animation --title "Spring sale" --format email --html scene.html --css scene.css --script scene.mjs',
    'brew-cli content animation --title "Launch" --format story --html scene.html --script scene.mjs --fps 30',
  ],
  run: async ({ ctx, flags }) => {
    const stdinFlags = ['html', 'css', 'script'].filter(
      (key) => flags[key] === '-'
    )
    if (stdinFlags.length > 1) {
      throw new CliUsageError(
        'Only one of --html, --css and --script can read stdin (-).'
      )
    }
    const base = await readJsonFlag(ctx, flags.input, '--input')
    const [html, css, script] = await Promise.all([
      readTextFlag(ctx, flags.html, '--html'),
      readTextFlag(ctx, flags.css, '--css'),
      readTextFlag(ctx, flags.script, '--script'),
    ])
    const input = mergeInput(base, {
      title: flagString(flags.title),
      format: flagString(flags.format),
      html,
      css,
      script,
      height: flagInt(flags.height, '--height'),
      fps: flagInt(flags.fps, '--fps'),
      seed: flagInt(flags.seed, '--seed'),
    })
    if (typeof input.html !== 'string') {
      throw new CliUsageError('HTML is required (--html <path|-> or --input).')
    }
    if (typeof input.script !== 'string' || input.script === '') {
      throw new CliUsageError(
        'A scene script is required (--script <path> or --input).'
      )
    }
    const data = await rawRequest<Output>(ctx, {
      method: 'POST',
      path: '/v1/content/animation',
      body: asSdkInput<Input>(input),
      ...requestOptions(flags),
    })
    return { data }
  },
})
