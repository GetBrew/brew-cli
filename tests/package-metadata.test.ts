import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'
import { runCli } from './helpers/run-cli'

type PackageManifest = {
  readonly bin?: Readonly<Record<string, string>>
  readonly description: string
  readonly files?: readonly string[]
}

const manifest = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8')
) as PackageManifest

describe('npm package metadata', () => {
  it('describes the same canvas and email workflow in npm, help and the agent manifest', async () => {
    const help = await runCli(['--help'])
    const agent = await runCli(['docs', '--agent'])
    expect(manifest.description).toMatch(/\bcanvas\b/i)
    expect(manifest.description).toMatch(/\bemails?\b/i)
    expect(help.stdout.replace(/\s+/g, ' ')).toContain(manifest.description)
    expect(agent.json).toMatchObject({ description: manifest.description })
  })

  it('ships the compiled brew-cli executable', () => {
    expect(manifest.bin).toEqual({ 'brew-cli': 'dist/bin.js' })
    expect(manifest.files).toContain('dist')
  })
})
