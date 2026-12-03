import {
  lstatSync,
  mkdtempSync,
  readFileSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  configPath,
  readConfig,
  updateConfig,
  writeConfig,
} from '../../src/lib/config-store'

function tempEnv(): Record<string, string> {
  return { BREW_CLI_CONFIG_DIR: mkdtempSync(join(tmpdir(), 'brew-cli-test-')) }
}

describe('config store', () => {
  it('round-trips config with owner-only permissions', () => {
    const env = tempEnv()
    const path = writeConfig(env, {
      apiKey: 'brew_abcdefghijklmnopqrstuvwxyz012345',
      brandId: 'bd_1',
    })
    expect(path).toBe(configPath(env))
    expect(readConfig(env)).toEqual({
      apiKey: 'brew_abcdefghijklmnopqrstuvwxyz012345',
      brandId: 'bd_1',
    })
    expect(statSync(path).mode & 0o777).toBe(0o600)
  })

  it('merges updates and removes keys set to undefined', () => {
    const env = tempEnv()
    writeConfig(env, { apiKey: 'brew_key', brandId: 'bd_1' })
    updateConfig(env, {
      apiKey: undefined,
      apiUrl: 'http://localhost:3000/api',
    })
    expect(readConfig(env)).toEqual({
      brandId: 'bd_1',
      apiUrl: 'http://localhost:3000/api',
    })
  })

  it('returns an empty config when the file does not exist', () => {
    expect(readConfig(tempEnv())).toEqual({})
  })

  it.each(['not json', '[]', 'null', '{"apiKey":42}'])(
    'preserves malformed configuration %s',
    (invalid) => {
      const env = tempEnv()
      const path = configPath(env)
      writeFileSync(path, invalid)
      expect(() => readConfig(env)).toThrow('Invalid CLI configuration')
      expect(() => updateConfig(env, { brandId: 'bd_new' })).toThrow(
        'Invalid CLI configuration'
      )
      expect(readFileSync(path, 'utf8')).toBe(invalid)
    }
  )

  it('updates the file targeted by a symlink and preserves the link', () => {
    const env = tempEnv()
    const path = configPath(env)
    const target = join(env.BREW_CLI_CONFIG_DIR ?? '', 'shared.json')
    writeFileSync(target, '{"apiKey":"brew_key"}')
    symlinkSync(target, path)
    updateConfig(env, { brandId: 'bd_new' })
    expect(lstatSync(path).isSymbolicLink()).toBe(true)
    expect(readConfig(env)).toEqual({ apiKey: 'brew_key', brandId: 'bd_new' })
    expect(statSync(target).mode & 0o777).toBe(0o600)
  })
})
