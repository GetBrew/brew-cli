import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { satisfies, validRange } from 'semver'

export function checkReleaseSdk(dependency: string, installed: unknown): void {
  if (dependency.trim() === '' || validRange(dependency) === null) {
    throw new Error(
      'Release requires a registry version of @brew.new/sdk. Publish the SDK first, replace the source dependency and regenerate bun.lock.'
    )
  }
  if (
    typeof installed !== 'object' ||
    installed === null ||
    !('name' in installed) ||
    installed.name !== '@brew.new/sdk' ||
    !('version' in installed) ||
    typeof installed.version !== 'string' ||
    !satisfies(installed.version, dependency)
  ) {
    throw new Error(
      `Installed @brew.new/sdk does not match ${dependency}. Check bun.lock and run bun install --frozen-lockfile.`
    )
  }
}

if (import.meta.main) {
  const { dependencies } = await import('../package.json')
  const installed: unknown = JSON.parse(
    readFileSync(
      join(import.meta.dirname, '../node_modules/@brew.new/sdk/package.json'),
      'utf8'
    )
  )
  checkReleaseSdk(dependencies['@brew.new/sdk'], installed)
}
