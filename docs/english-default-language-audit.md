# English-standard product language audit — 2026-09-09

## Current policy

The latest user instruction restores Simplified and Traditional Chinese, always at the bottom of the language list. Fresh visits default to English regardless of browser language; explicit saved language preferences remain respected. Frontend order: English, French, Russian, Japanese, Vietnamese, Simplified Chinese, Traditional Chinese. All product errors use English as the standard, including when the UI is Chinese. Backend messages, email templates and system notifications remain English.

## Implemented

- Fresh visits always start in English, independent of browser language. Saved Chinese preferences normalize to the appropriate supported Chinese variant; only missing/unsupported preferences default to English.
- Both language menus use Globe; Chinese menu choices, lazy translation loaders and date-picker locales are restored at lowest priority. Axios and bootstrap always request English responses.
- Verification/reset email subjects and bodies, authentication/2FA/Passkey errors, anti-abuse responses, payment/subscription errors, channel alerts, administrative notifications, billing and audit messages now use English.
- Initial inventory of 236 direct Chinese JSON message sites is superseded by the broader cleanup: 484 distinct reviewed backend literals plus a follow-up billing/relay pass. These are source strings, not a count of broken screens.
- Model synchronization defaults to English metadata. Built-in payment names, ratio presets, locale-sensitive counts/currency/date displays, and stray Chinese fragments in active frontend translations are corrected.
- Known historic vendor names, default group/payment/chat labels and built-in log templates normalize on read. Vendor IDs, routing, amounts, custom content, and stored ledger data remain intact; no production database rewrite was performed.
- `web/scripts/check-product-language.mjs` is part of build/build:check and also available as language:check. It rejects unexpected Chinese literals in the covered product-source directories and English/French/Russian/Vietnamese translations, with native language names explicitly permitted.

- `web/src/i18n/english-errors.json` defines 394 shared English error/validation keys. Locale resources override those keys with their English standard values while ordinary UI copy follows the selected language. Add new translated error keys to this catalog.

## Boundaries

Source comments, internal diagnostic logs, upstream licensing, compatibility matching inputs, user-authored content, and raw third-party output are preserved. The guard is a regression check for its documented source scope, not proof that every possible upstream response or custom database value is English. External WeChat workflows were not independently validated.

## Verification

- Previous full `go test ./...`: passed. After restoring Chinese preferences, affected common/i18n/model packages passed again, including preference persistence.
- Previous language cleanup: 28 frontend tests passed. Latest language-policy revision: 13 tests passed across 5 files, including actual Chinese resource loading with English errors, Chinese options last, explicit preference preservation, and English request headers.
- Frontend typecheck, production build, product-language guard, touched-language-file lint and git diff whitespace check: passed.
- Original mixed working directory had unrelated navigation test failures. The isolated release against remote main passes 415 frontend tests across 110 files, each run independently, plus full Go tests, independent relaykit build, typecheck and production build.
- Built frontend in a local browser: English sign-in and English invalid-credentials toast confirmed using a mocked API. The mock does not support the homepage and its homepage route reached the error page; this is not a completed homepage end-to-end test. Globe/menu choices also have targeted source regression coverage.
- No real verification/reset email was sent in this task.

## Production status

Not deployed. Read-only production checks found five Chinese values in public pricing data: two default group descriptions and three vendor names; compatibility handling was added locally. Public status/notice and inspected legal/about settings were English. Deployment and real registration/password-reset email acceptance remain outstanding. No production settings or records were changed.

## Deployment preflight follow-up

- Fixed Docker frontend-stage source layout: the language guard scans backend directories, so those directories must be copied before `bun run build`. The former web-only stage would fail with missing directories. The revised COPY layout was recreated in a temporary directory and the guard passed; this does not constitute a full container image build.
- Release changes have been isolated on codex/english-standard-release based on remote main b3af9b13. Unrelated original working-directory changes remain untouched. Frontend and backend must be released together. Production deployment and real email acceptance remain separate steps.

- Touched legacy auth forms use useWatch for the email subscription and explicitly preserve consent reset when site requirements change; no auth or payment flow redesign is included.
