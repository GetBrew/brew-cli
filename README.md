# brew-cli

The official CLI for the [Brew API](https://docs.brew.new/api-reference/overview).

[Brew](https://brew.new) is a creative marketing canvas with built-in marketing
infrastructure for teams and AI agents. Email is the channel Brew supports
today.

Give your agent the ID of an email design on the canvas. From the terminal it
can read your team's comments, revise that email, and send a test email. After
the campaign goes out, use the same ID to see which sends got clicks.

## Install

```bash
npm install -g @brew.new/cli
npx @brew.new/cli --help
```

```bash
brew install getbrew/tap/brew-cli
```

Each [GitHub release](https://github.com/GetBrew/brew-cli/releases) includes
binaries for macOS (arm64/x64), Linux (x64/arm64), and Windows.

## Quick start

Create a key for your brand at [brew.new/settings/api](https://brew.new/settings/api).
Sign in and find a saved email design.

```bash
brew-cli login
brew-cli doctor
brew-cli whoami
brew-cli emails list --status ready --limit 10
```

Replace `em_123` with an ID from that list to read the email, check open
comments, and look up past sends.

```bash
brew-cli emails get em_123 --include text,links,versions
brew-cli emails comments list em_123 --include messages
brew-cli sends list --email em_123 --json
```

To send a test email, replace the address below with your own brand member
address. This delivers a real test email to that address only.

```bash
brew-cli emails send em_123 --test --to you@company.com --subject "Launch preview"
```

Use `brew-cli emails send --help` for campaign options and
`brew-cli docs --agent` for the full command manifest.

## Authentication

| Precedence | Source |
| --- | --- |
| 1 | `--api-key <key>` flag |
| 2 | `BREW_API_KEY` environment variable |
| 3 | `~/.config/brew-cli/config.json` (written by `brew-cli login`, mode 0600) |

A key covers one brand or the whole organization. With an organization key,
select a brand for brand-specific commands using `--brand <brandId>`,
`BREW_BRAND_ID`, or `brew-cli config set brandId …`.

For local development, set `--api-url http://localhost:3000/api` or
`BREW_API_URL`. The default is production.

## Agent contract

- **Output.** `--json` prints API envelopes verbatim. It's automatic when
  stdout isn't a TTY. Data goes to stdout and progress goes to stderr.
  Errors on stderr include a stable `code`, the request ID, and any field
  `details` the API provides.
- **Exit codes.** `0` success · `1` API/runtime · `2` usage · `3` auth ·
  `4` confirmation required · `130` interrupted (SIGINT) ·
  `143` terminated (SIGTERM). After printing its envelope an interrupted
  CLI re-raises the signal, so a shell loop around it stops too.
  Unknown commands exit with code 2.
- **Deadlines.** `--timeout <duration>` (`90s`, `1500ms`, `5m`) covers
  the response body, retries, and every `--all` page. Long commands like
  `emails generate` and `content gif` default to the SDK's per-call timeout.
  Use `--max-retries <n>` to limit retries or Ctrl-C to stop waiting.
- **Confirmation.** Destructive commands such as campaign sends and
  deletes prompt for confirmation on a TTY. In scripts, exit 4 includes
  a `confirmCommand` in the JSON envelope. Use `--yes` only after approval.
- **Test sends.** `emails send --test` skips the confirmation prompt.
- **Discovery.** `brew-cli docs --agent` prints the local manifest of
  commands, flags, classes, routes, environment variables, and exit codes.
  `brew-cli docs api` fetches the live `GET /v1/help` catalog.
  Use `brew-cli api <method> <path>` for operations without a dedicated command.
- **Input.** Pass bodies with `--input <json|->` and files with
  `--file <path|->`. Files and stdin must be UTF-8. Invalid bytes, such as
  a Windows-1252 character in a CSV, cause exit 2 before upload.

### Recover a write

Brew can finish a write after a timeout, interruption, or lost connection.
If the error envelope includes a `retryCommand`, it uses the original
`idempotencyKey` to recover the result. Keep the same key across process
restarts on operations that support replay.

If the API's idempotency store is degraded, writes other than sends can
proceed without replay protection. For writes that must happen once, such
as creating a brand, pass `--max-retries 0`. Check the result before retrying.

- **Saved email.** `409 EMAIL_RESULT_UNAVAILABLE` means the generation or
  edit committed. Do not repeat the write. Use `error.details.emailId` and
  `emailVersionId` to retrieve it with
  `brew-cli emails get <emailId> --email-version-id <emailVersionId> --include html`.
- **Image upload.** If `content upload-image` fails during finalization,
  the error preserves `uploadId` and `idempotencyKey`. Its recovery command
  calls `content add-image --upload-id <original-id>` with the original
  key and brand, even after a timeout or interruption. A failure opening
  the upload or transferring bytes has no finalization recovery command.

### Read multiple pages

Filtered list pages can be empty while more pages remain, so follow their
cursor or pass `--all` across resumed lists and comment threads. A repeated
or cyclic cursor makes `--all` exit with code 1 and `CLI_PAGINATION` on
stderr with fetched page and item counts; the CLI never offers a cyclic
cursor as a resume point or reports a truncated result as successful.

For large exports, `brew-cli contacts list --all --ndjson` writes one JSON
object per line as each page arrives and waits for stdout before reading the
next page (omit `--json` in this mode). A failed stream can leave partial
output, including a partial line, so check the exit code before using the
file and restart with a fresh output file and the original flags after a
failure.

In a pipeline, inspect `error.progress` on stderr. `rowsFetched` and
`pagesFetched` count API results, while `rowsWritten` and `pagesWritten`
count only fully written pages (including empty pages) and cannot tell you
what a downstream process saved.

## Command reference

The [generated command reference](./docs/commands/README.md) lists every
command with flags and examples. Resource groups: `contacts`, `fields`,
`emails` (+ `groups`, `comments`, `inbox-placement-tests`), `sends`,
`audiences`, `automations` (+ `triggers`, `runs`, `audience-runs`,
`trigger-instances`), `analytics`, `insights`, `brand`, `brands`, `content`,
`templates`, `flows`, `chats`, `notifications`, and `integrations` (+ `events`),
plus `domains`, `webhooks`, `api-keys`, `contracts`, `canvas sessions`, and
`login`/`logout`/`whoami`/`config`/`usage`/`health`/`doctor`/`docs`/`api`.

Use `<group> get <id>` for a single record; an unknown ID returns the API's
typed `404`. `notifications list` and `emails comments list` are list-only.
Read one thread with `emails comments list <emailId> --comment-id <id>`.

**Embed the canvas.** Create brands with an organization key and poll
`brands get <brandId>` until `ready: true`. Use `--brand <brandId>` to
generate or import emails and create scoped `canvas sessions` grants.
Keep API keys on your backend and pass only scoped session credentials to
the browser. See the [integration guide](https://docs.brew.new/sdks/typescript/white-label-email-editor)
for the SDK and host authorization flow.

**Import email designs.** Imports accept HTML, MJML, JSX, and saved EML
messages. The JSON result includes an `assetReport` with asset counts and
warnings.

**Choose a language.** Use `emails generate --lang <code>` (ISO 639-1,
`zh-Hans`, or `zh-Hant`) or let Brew detect the language.
`emails edit <emailId> --lang <code>` sets it without an AI run.
Read the saved `lang` with `emails get` or use `--clear-lang` to resume detection.

## How this repo stays in sync with the API and SDK

The CLI uses [`@brew.new/sdk`](https://www.npmjs.com/package/@brew.new/sdk)
for typed requests, retries, and errors. The app's Zod contracts generate
the OpenAPI spec. Both repositories mirror it in `openapi/public-api-v1.yaml`.

- **SDK parity** checks every installed SDK method for a matching command
  or a reviewed exception.
- **Spec parity** checks every operation, including routes without an SDK
  method, for a command or reviewed exception.
- **Nightly spec check** compares the live spec with the local copy and
  opens an issue if they differ.
- **`brew-cli doctor`** checks the installed CLI against the live
  `GET /v1/help` catalog. It checks authentication when a key is present.
  See the [agent skill](./skills/brew-cli/SKILL.md) for exit codes and recipes.

Development and release checks use Bun from `package.json#packageManager`.
With Python 3.10+ and pip installed, run `bun install` followed by
`bun run comments:setup` before lint or release validation.

The CLI passes command metadata to `docs` and `doctor` when it builds
the command tree. Neither handler imports the live registry.

[Contributor guide](./AGENTS.md) · [Release process](./RELEASING.md)

## License

MIT
