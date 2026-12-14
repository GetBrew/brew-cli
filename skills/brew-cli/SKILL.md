---
name: brew-cli
description: Use brew-cli to work with the same email designs your team reviews on Brew’s shared canvas. Read comments, edit drafts, send tests and check campaign results through the Brew API. Use for Brew contacts, audiences, automations, domains, analytics and API verification, including local development.
---

# brew-cli for agents

Find commands in the generated
[command reference](../../docs/commands/README.md). JSON output is automatic
when stdout is piped.

## Start every session with the trust check

```bash
brew-cli doctor
```

Exit 0 means the API is reachable and the CLI covers its live operations.
When a key is supplied, authentication must also pass; without a key the
report has `authValid: null`.

For exit 1, read the report. Update the CLI if `DRIFT` lists missing operations.
Authentication and connectivity errors include a suggested fix.

## Auth and targeting

- `BREW_API_KEY` env var (or `brew-cli login` once, or `--api-key`).
- Default target is production. For local development use
  `BREW_API_URL=http://localhost:3000/api`.
- Organization-scoped keys need `--brand <brandId>` / `BREW_BRAND_ID` on
  brand-scoped commands (`brands list` shows ids).

## The contract you can rely on

- Exit codes: 0 ok · 1 API error · 2 usage · 3 auth · 4 confirmation
  required · 130/143 interrupted by SIGINT/SIGTERM. Errors are JSON
  envelopes on stderr with stable `code`s and `requestId`.
- A write that ends `CLI_TIMEOUT`, `CLI_CONNECTION` or `CLI_INTERRUPTED`
  (or a 5xx) may still complete on the server. Check the command's replay
  contract in its help or manifest. For replay-protected writes, use the
  envelope's `retryCommand` with the same idempotency key.
- A `409 IDEMPOTENCY_IN_PROGRESS` means wait before retrying. For non-replaying
  writes, reconcile the outcome before repeating the operation; an
  `--idempotency-key` flag alone does not guarantee replay protection.
- A degraded idempotency store removes replay protection for writes other than sends.
  For a write that must happen once, pass `--max-retries 0` and check the
  result before retrying.
- `--timeout <duration>` bounds the whole command (body, retries, pages);
  use it to fit a tool-call budget. `--max-retries 0` for one attempt.
- Sends, deletes, fires and cancels require approval. In scripts, exit 4
  includes a `confirmCommand` to run after a human approves. Never pass
  `--yes` for a real campaign send without explicit human instruction.
- To send a test, use `emails send <emailId> --test --to <address> --subject "Preview"`.
  This delivers email and skips the confirmation prompt.
- Tests (including `automations test` with `testRecipient`) can reach teammates
  who have access to the brand, including yourself. Addresses on the brand's
  verified sending domains also qualify. Other recipients trigger
  `422 TEST_RECIPIENT_NOT_ALLOWED` with `details.recipients`.
- `--input '<json>'` (or `-` for stdin) carries full request bodies;
  positional ids always win over `--input`. `--all` drains pagination.
  Replay safety follows the command contract, including for commands that
  accept `--idempotency-key`.
- Every collection with ids to look up has a real detail read (`<group> get
  <id>`) returning the BARE row; list routes reject id filters
  (`notifications list` and `emails comments list` are list-only).
- Runs, sends, audience builds and inbox placement tests share these statuses.
  `queued | scheduled |
  running | paused | completed | partially_completed | failed | canceled`.

## Review a design with the team

Use `emails list --status ready` to find a design on the canvas.
Keep its `emailId` when reading versions and open comments or making
a requested edit.

Use `sends list --email <emailId> --json` to see
results for past sends. A `sendId` identifies one delivery of the design.

## Recipes

```bash
brew-cli docs --agent
brew-cli docs api
brew-cli contacts search --filter email:contains:@acme.com --json
brew-cli emails get <emailId> --include html,versions
brew-cli emails get <emailId> --email-version-id <id>
brew-cli emails preview-clients <emailId>
brew-cli emails get-client-preview <previewId>
brew-cli sends get <sendId> --include events
brew-cli insights list --severity critical
brew-cli insights list --include pulse,report,suggestions,memo --json
brew-cli emails comments list <emailId> --include messages
brew-cli emails comments list <emailId> --comment-id <cmt_…> --all --json
brew-cli chats list
brew-cli notifications list --type email_send_failed
brew-cli domains health <domainId> --include scoreHistory,scoreRuns
brew-cli contacts get <email> --include openProfile
brew-cli content upload-image ./logo.png
brew-cli brand delete-image <assetId> --yes
brew-cli api GET '/v1/sends?kind=campaign'
```

To verify an API change locally, start the dev server and set `BREW_API_URL`
to its API base URL. Run the matching command or use `brew-cli api`. The
CLI prints the response envelope in JSON mode.
