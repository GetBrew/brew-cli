import type { ContentTransformRequest } from '@brew.new/sdk'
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
  requestOptions,
} from '../../lib/input'
import { TRANSFORM_DEFAULT_TIMEOUT_MS } from '../../lib/long-running'

export const contentTransformCommand = defineCommand({
  path: ['content', 'transform'],
  summary: 'Transform a hosted image',
  sdkMethod: 'content.transform',
  route: { method: 'POST', path: '/v1/content/transform' },
  commandClass: 'write',
  defaultTimeoutMs: TRANSFORM_DEFAULT_TIMEOUT_MS,
  isCredited: true,
  flags: [
    { flag: '--url <url>', summary: 'Image URL to transform' },
    {
      flag: '--operation <op>',
      summary:
        'optimize | resize | remove_background | upscale | separate_layers | svg_layering (default: optimize)',
    },
    {
      flag: '--subject <text>',
      summary: 'Subject to keep (remove_background)',
    },
    {
      flag: '--layer-count <n>',
      summary: 'Number of layers, 2-6 (separate_layers)',
    },
    { flag: '--width <n>', summary: 'Target width (resize)' },
    { flag: '--height <n>', summary: 'Target height (resize)' },
    { flag: '--prompt <text>', summary: 'Guidance for resize or svg_layering' },
    {
      flag: '--resolution <res>',
      summary: 'Resolution for resize, upscale or separate_layers',
    },
    {
      flag: '--output-format <format>',
      summary: 'png | jpeg | webp (resize)',
    },
    INPUT_FLAG,
    IDEMPOTENCY_FLAG,
  ],
  examples: [
    'brew-cli content transform --url https://cdn.example.com/hero.png',
    'brew-cli content transform --url https://cdn.example.com/hero.png --operation separate_layers --layer-count 3',
    'brew-cli content transform --url https://cdn.example.com/hero.png --operation resize --width 1200 --height 630',
  ],
  run: async ({ ctx, flags }) => {
    const base = await readJsonFlag(ctx, flags.input, '--input')
    const input = mergeInput(base, {
      operation: flagString(flags.operation),
      imageUrl: flagString(flags.url),
      subject: flagString(flags.subject),
      layerCount: flagInt(flags.layerCount, '--layer-count'),
      width: flagInt(flags.width, '--width'),
      height: flagInt(flags.height, '--height'),
      prompt: flagString(flags.prompt),
      resolution: flagString(flags.resolution),
      outputFormat: flagString(flags.outputFormat),
    })
    if (typeof input.imageUrl !== 'string' || input.imageUrl === '') {
      throw new CliUsageError('An image URL is required (--url or --input).')
    }
    if (
      input.operation === undefined &&
      (input.layerCount !== undefined || input.layers !== undefined)
    ) {
      input.operation = 'separate_layers'
    }
    if (input.operation === undefined && input.subject !== undefined) {
      input.operation = 'remove_background'
    }
    if (input.operation === undefined) {
      const hasResizeKnobs = [
        input.width,
        input.height,
        input.prompt,
        input.resolution,
        input.outputFormat,
      ].some((value) => value !== undefined)
      input.operation = hasResizeKnobs ? 'resize' : 'optimize'
    }
    const options = requestOptions(flags)
    const result = await ctx
      .client()
      .content.transform(
        asSdkInput<ContentTransformRequest>(input),
        input.operation === 'optimize' || ctx.budget.attemptMs !== undefined
          ? options
          : { ...options, timeoutMs: TRANSFORM_DEFAULT_TIMEOUT_MS }
      )
    return { data: result }
  },
})
