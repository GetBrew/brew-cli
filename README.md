# brew-cli

Official agent-first command-line interface for the [Brew](https://brew.new)
public API — manage contacts, email designs, campaigns, automations,
audiences, domains, and analytics from the terminal, a script, or an AI
agent.

Built as a thin shell over [`@brew.new/sdk`](https://www.npmjs.com/package/@brew.new/sdk):
the SDK carries the typed transport (retries, idempotency, error
envelopes, types generated from the canonical OpenAPI spec), the CLI adds
the command surface and the agent contract. One source of truth end to
end: Zod contracts → OpenAPI → SDK → CLI, drift-gated at every hop.

## Install

```bash
npm install -g @brew.new/cli
npx @brew.new/cli --help
```

```bash
brew install getbrew/tap/brew-cli
```

Prebuilt binaries for macOS (arm64/x64), Linux (x64/arm64), and Windows
are attached to every [GitHub Release](https://github.com/GetBrew/brew-cli/releases).

## Quick start

```bash
brew-cli login
brew-cli doctor
brew-cli whoami
brew-cli contacts search --filter email:equals:jane@example.com
brew-cli emails list --limit 10
brew-cli emails send em_123 --test --to you@company.com
brew-cli content upload-image ./logo.png
```

Every command supports `--json` (automatic when stdout is piped), prints
data on stdout and progress on stderr, and documents itself:

```bash
brew-cli emails send --help
```

## Authentication

| Precedence | Source |
| --- | --- |
| 1 | `--api-key <key>` flag |
| 2 | `BREW_API_KEY` environment variable |
| 3 | `~/.config/brew-cli/config.json` (written by `brew-cli login`, mode 0600) |

Keys are created at [brew.new/settings/api](https://brew.new/settings/api).
A key is scoped either to ONE brand or to the whole organization.
Organization-scoped keys must name a brand on brand-scoped commands:
`--brand <brandId>`, `BREW_BRAND_ID`, or `brew-cli config set brandId …`.
Other environments: `--api-url http://localhost:3000/api` or
`BREW_API_URL`.

## Agent contract

Designed for AI agents as first-class users:

- **Structured everything** — `--json` prints API envelopes verbatim;
  auto-enabled when stdout is not a TTY. Errors are JSON envelopes on
  stderr with stable `code`s, the `x-request-id`, and `details` when
  the API names the offending fields (a trigger fire's `400 INVALID_PAYLOAD`).
- **Semantic exit codes** — `0` ok · `1` API/runtime · `2` usage ·
  `3` auth · `4` confirmation required · `130` interrupted (SIGINT) ·
  `143` terminated (SIGTERM). After printing its envelope an interrupted
  CLI re-raises the signal, so a shell loop around it stops too.
- **Every request is bounded** — the deadline covers the response body,
  not only the headers. `--timeout <duration>` (`90s`, `1500ms`, `5m`)
  caps the whole command, retries and `--all` pages included; long-running
  commands (`emails generate`, `content gif`, …) default to the SDK's own
  per-call budget. `--max-retries <n>` tunes the retry loop. Ctrl-C stops
  a request wherever it is.
- **Replay, don't repeat** — the API keeps working after the CLI
  disconnects, so a write that timed out, lost its connection or was
  interrupted may still complete. When replay is supported, its envelope
  carries the original `idempotencyKey` and a `retryCommand` that recovers
  the first attempt's result. Use that command when present. The replay
  needs the API's idempotency store: while it is
  degraded, writes other than sends run without it, so for a write that
  must not happen twice (creating a brand, say) pass `--max-retries 0` and
  check whether it landed before you re-run it.
- **Confirmation protocol** — irreversible commands (sends, deletes,
  trigger fires) never hang waiting for input: non-interactive callers
  get exit `4` plus a JSON envelope containing a ready-to-run
  `confirmCommand`; pass `--yes` to proceed. Humans on a TTY get a y/N
  prompt. Test sends (`emails send --test`) skip the gate.
- **Saved email recovery** — `409 EMAIL_RESULT_UNAVAILABLE` means the
  generation or edit committed. Do not repeat the write. Read the exact
  saved result using `error.details.emailId` and `emailVersionId`:
  `brew-cli emails get <emailId> --email-version-id <emailVersionId> --include html`.
  The error preserves these identifiers and the API's recovery guidance.
- **Image upload recovery** — if `content upload-image` fails during
  finalization, its error preserves `uploadId` and `idempotencyKey`. The
  recovery command calls `content add-image --upload-id <original-id>`
  with the original key and brand; it never repeats the file helper.
  This also covers finalization timeouts and interrupts. An earlier
  upload-opening or byte-upload failure has no finalization recovery command.
- **No fuzzy matching** — unknown commands fail hard with exit 2.
- **Machine-readable discovery** — `brew-cli docs --agent` prints the
  full manifest (commands, flags, classes, routes, env, exit codes);
  `brew-cli docs api` fetches the live `GET /v1/help` catalog;
  `brew-cli api <method> <path>` is the raw escape hatch for anything
  the CLI has no dedicated command for yet.
- **Pipes and stdin** — `--input <json|->` and `--file <path|->`
  everywhere bodies or files are needed; `--all` drains cursor
  pagination; `--idempotency-key` makes retries safe across process
  restarts. Files and stdin are read as UTF-8; bytes that are not UTF-8
  (such as Excel's default Windows-1252 "CSV") exit 2 before anything is
  sent, instead of reaching Brew as `�`.

Filtered list pages can be empty while more pages remain. Follow their cursor
or use `--all`. When `--all` receives a repeated or cyclic cursor, it exits with code 1 and
`CLI_PAGINATION` on stderr. It emits no truncated success payload. Error details
include the fetched page and item counts; a cyclic cursor is not offered as a
resume point. This also covers resumed lists and a comment thread's older
message slices. Empty pages with an advancing cursor continue normally.

For large contact exports, `brew-cli contacts list --all --ndjson` writes one
JSON object per line as each page arrives. It waits for stdout before reading
the next page. Omit `--json` in this mode. A failed stream may leave partial
output, so check the exit code before using the file. Restart with a fresh
output file and the original flags after a failure. In a pipeline, inspect
`error.progress` on stderr. `rowsFetched` and `pagesFetched` count API
results. `rowsWritten` and `pagesWritten` count only fully written pages,
including empty pages. A failed write can leave a partial line. These
counters cannot tell you what a downstream process saved.

## Command reference

The full generated reference lives in
[`docs/commands/README.md`](./docs/commands/README.md). Resource groups:
`contacts`, `fields`, `emails` (+ `groups`, `comments`), `sends`,
`audiences`, `automations` (+ `triggers`, `runs`, `audience-runs`,
`trigger-instances`), `product-events`, `analytics`, `insights`, `brand`, `brands`, `content`,
`templates`, `flows`, `chats`, `notifications`, `integrations` (+ `events`), plus
`canvas sessions` and `login`/`logout`/`whoami`/`config`/`usage`/`health`/`docs`/`api`.

For product analytics, ask an organization admin to create a brand-scoped
`product_events` key under **Settings → API**. Set `BREW_API_KEY` on the
server. For an organization-wide key, select a brand with `--brand <brandId>`.
This example records an anonymous event in the selected brand.

```sh
brew-cli product-events track --event trial_started --event-id trial_123 --anonymous-id visitor_42 --json
```

Use a new event ID for each occurrence and reuse it for retries. Check
`rejected` and each entry in `results` even on HTTP success. Acceptance
means queued. `product-events batch` accepts 1 to 100 events in a JSON
object with an `events` array. `identify` links an authenticated user ID
to browser history without granting marketing consent. Give the short-lived
`identity-token` result only to the authenticated browser it belongs to.

For an embedded editor, create brands with an organization-scoped key,
poll `brands get <brandId>` until `ready: true`, then use `--brand <brandId>`
to generate or import emails and create scoped `canvas sessions` grants.
Keep API keys on the host's backend; pass only the scoped session credentials
to the browser. See the [white-label integration guide](https://docs.brew.new/sdks/typescript/white-label-email-editor)
for the complete SDK and host authorization flow. Imports accept HTML, MJML,
JSX, and saved EML messages; JSON output includes the import's `assetReport`
with asset counts and warnings.

`emails generate --lang <code>` names the language of the copy (ISO 639-1, or
`zh-Hans` / `zh-Hant`); omit it and Brew detects it. `emails edit <emailId>
--lang <code>` sets it without an AI run, and Brew keeps that value from then
on; `--clear-lang` clears it so Brew reads the language again. `emails get`
returns it as `lang`.

Every collection with ids to look up has a real detail read — `<group> get
<id>` returns the bare row, and an unknown id surfaces the API's own typed
`404`. `notifications list` and `emails comments list` are list-only (one
comment thread is `emails comments list <emailId> --comment-id <id>`).

## How this repo stays in sync with the API, MCP, and SDK

The app repo's Zod contracts generate the OpenAPI spec, which is mirrored
into this repo (`openapi/public-api-v1.yaml`) and the SDK byte for byte.
Two parity tests gate CI here:

- **SDK parity** walks the installed `@brew.new/sdk` client and fails if
  any method lacks a command or a reviewed skip entry — so an SDK upgrade
  that ships new surface fails the build until the CLI ships it too.
- **Spec parity** walks the vendored spec and fails on any operation
  without a command route or a reviewed skip — including operations the
  SDK itself has not wrapped yet, making this repo the outermost
  completeness sentinel of the whole chain.
- **The nightly spec-drift sentinel** downloads the live published spec
  and diffs it against the vendored copy, opening a labeled issue the day
  the real API grows past this CLI.
- **`brew-cli doctor`** closes the loop at runtime: it diffs the installed
  command surface against the server's live `GET /v1/help` catalog and
  exit-codes the verdict, so agents can gate work on a current, authed,
  in-sync CLI. Agents: see [`skills/brew-cli/SKILL.md`](./skills/brew-cli/SKILL.md).

Contributor guide: [`AGENTS.md`](./AGENTS.md) · Release process:
[`RELEASING.md`](./RELEASING.md).

Development and release checks use Bun from `package.json#packageManager`.
With Python 3.10+ and pip installed, run `bun install` followed by
`bun run comments:setup` before lint or release validation.
Command metadata is supplied by CLI composition to `docs` and `doctor`; these
handlers do not import the live registry.

## License

MIT
