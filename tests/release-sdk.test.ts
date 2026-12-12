import { describe, expect, it } from 'vitest'
import { checkReleaseSdk } from '../scripts/check-release-sdk'

const installed = { name: '@brew.new/sdk', version: '13.4.0' }

describe('CLI release SDK dependency', () => {
  it.each(['^13.3.0', '13.4.0', '~13.4.0'])(
    'accepts a matching registry dependency %s',
    (value) => {
      expect(() => checkReleaseSdk(value, installed)).not.toThrow()
    }
  )

  it.each([
    '',
    'git+https://github.com/GetBrew/typescript-sdk.git#1234567',
    'github:GetBrew/typescript-sdk',
    'file:../sdk.tgz',
    'link:../sdk',
    'workspace:*',
    'https://example.com/sdk.tgz',
  ])('blocks a non-registry dependency %s', (value) => {
    expect(() => checkReleaseSdk(value, installed)).toThrow('registry version')
  })

  it.each([
    null,
    {},
    { ...installed, name: 'other' },
    { ...installed, version: '13.2.0' },
  ])('rejects an unexpected installed package %o', (pkg) => {
    expect(() => checkReleaseSdk('^13.3.0', pkg)).toThrow('does not match')
  })
})
