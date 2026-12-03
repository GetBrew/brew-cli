import {
  lstatSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import {
  configPath,
  readConfig,
  updateConfig,
  writeConfig,
} from '../../src/lib/config-store'

vi.mock('node:fs', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs')>()
  return {
    ...fs,
    renameSync: vi.fn(fs.renameSync),
    writeFileSync: vi.fn(fs.writeFileSync),
  }
})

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

  it.each([
    ['write', writeFileSync],
    ['rename', renameSync],
  ] as const)(
    'preserves config and removes staging when %s fails',
    (_, save) => {
      const env = tempEnv()
      const path = writeConfig(env, { brandId: 'bd_original' })
      const before = readFileSync(path, 'utf8')
      vi.mocked(save).mockImplementationOnce(() => {
        throw new Error('Injected filesystem failure')
      })

      expect(() => updateConfig(env, { brandId: 'bd_new' })).toThrow(
        'Injected filesystem failure'
      )
      expect(readFileSync(path, 'utf8')).toBe(before)
      expect(readdirSync(env.BREW_CLI_CONFIG_DIR ?? '')).toEqual([
        'config.json',
      ])
    }
  )
})
