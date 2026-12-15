# Releasing `@brew.new/cli`

Tag-driven, mirroring `@brew.new/sdk`. One command sequence ships npm,
standalone binaries, the GitHub Release, and the Homebrew tap.

## Ship a version

After `bun install --frozen-lockfile`, run `bun run comments:setup` with Python
3.10+ and pip before the release checks.

### Canvas SDK Migration Gate

The canvas session commands now use `brew.canvas.sessions.create`, `refresh`,
and `revoke`. This change requires the SDK fix that preserves the revocation
JSON response. Do not release these commands with an SDK version that discards
that response.

SDK 13.0.0 preserves the revocation JSON response and is the minimum supported
SDK release for these commands. CLI 0.17.0 consumes that published registry
artifact.

For future upgrades, release the SDK first, then update the dependency and
regenerate `bun.lock` from its actual published artifact. Run frozen
installation, the full checks, and command-doc freshness before releasing the
CLI. A locally packed SDK must not hide dependency failures, and future
lockfile checksums must never be invented. The canvas tests must preserve
`{ revoked: true }`, the `--yes` gate, and one-attempt create/refresh requests.

### Contact Import SDK Minimum

`contacts import` and the `contacts import-csv` naming and row results use
`contacts.import` and the import response introduced in SDK 13.3.0. The
installed SDK dependency is declared in `package.json`.

### SDK Source Dependency Gate

Product events, integration events, image import and animation depend on SDK methods
in the immutable source dependency declared by `package.json`. That manifest
and `bun.lock` own the current pin; do not copy it into release instructions.

A fresh frozen install must build that source dependency without a locally
packed SDK. Before publishing the CLI, publish an SDK version containing those
methods, replace the source dependency with the actual registry version and
regenerate `bun.lock`. Run the parity suites, full release checks and generated
command-reference freshness check against that installed artifact.

The `product-events` commands require the SDK 14.1.0 `productEvents` methods
`track`, `trackBatch`, `identify` and `createIdentityToken`. Keep the same
event IDs and retry keys for repeated writes. The token command must issue
one request without an idempotency key, even when `--max-retries` is set.
Run `bun run parity` and `bun run test -- tests/commands/product-events.test.ts`
against the published SDK pin.

After the frozen install, run `bun run release:check-sdk` before tagging.
Pin `@brew.new/sdk` to the exact registry version tested in the frozen install.
A range can let a consumer keep an older SDK that lacks required exports.
The tag workflow checks the pin before creating public artifacts
and `prepublishOnly` repeats it for a direct npm publish. Development and
pull request builds can use an immutable Git revision.

```bash
npm version <patch|minor|major> --no-git-tag-version
git add package.json && git commit -m "Release vX.Y.Z"
git push origin main
git tag vX.Y.Z
git push origin vX.Y.Z
```

The workflow then:

1. Checks the SDK dependency and asserts `package.json#version` matches the tag.
2. Runs tsc + lint + tests (incl. both parity suites) + docs freshness +
   build.
3. Compiles standalone binaries via `bun build --compile` for
   darwin-arm64/x64, linux-x64/arm64, windows-x64
   (`scripts/build-binaries.ts`) and attaches them + `checksums.txt` to an
   auto-generated GitHub Release.
4. Runs `npm publish --provenance --access public` when `NPM_TOKEN` is configured.
5. Rewrites `Formula/brew-cli.rb` in `GetBrew/homebrew-tap`
   (`scripts/update-tap.ts`; skipped with a notice when
   `TAP_GITHUB_TOKEN` is absent).

The user-visible version comes from `package.json` at build time (tsup
`__CLI_VERSION__` define) — never hand-edit a version constant.

The release job uses GitHub-hosted `ubuntu-latest`: npm rejects provenance
from self-hosted runners. `CI_RUNNER_SMALL` controls CI and the spec sentinel;
it must not select the publishing runner.

## Install channels (what users get)

```bash
npm install -g @brew.new/cli
brew install getbrew/tap/brew-cli

```

## One-time setup

- **`NPM_TOKEN`** (repo secret): npm Automation token with publish access
  to the `@brew.new` org — same recipe as
  [typescript-sdk/RELEASING.md](https://github.com/GetBrew/typescript-sdk/blob/main/RELEASING.md).
- **`TAP_GITHUB_TOKEN`** (repo secret): fine-grained PAT with contents
  write on `GetBrew/homebrew-tap`.
- The tap repo itself: `GetBrew/homebrew-tap` with a `Formula/` directory
  (the release workflow writes `Formula/brew-cli.rb`).

## Version policy

| Change | Bump |
| --- | --- |
| New command, new flag, new optional behavior | minor |
| Bug fix, docs, internal refactor | patch |
| Removing/renaming a command, flag, exit code, or envelope field | major |

Published versions are immutable — ship a follow-up rather than fixing in
place. `npm deprecate` is the long-term knob.
