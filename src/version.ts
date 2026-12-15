import pkg from '../package.json'

declare const __CLI_VERSION__: string | undefined

export const CLI_NAME = 'brew-cli'
export const CLI_DESCRIPTION = pkg.description

export const CLI_VERSION =
  typeof __CLI_VERSION__ === 'string' ? __CLI_VERSION__ : '0.0.0-dev'
