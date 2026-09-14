# LakeLM support, alerts and analytics

Support is `mailto:support@lakelm.com`, confirmed by the operator. Public footer and Wallet link to this address. The root notification preference on production was separately updated to this address; code changes still need a release.

## Release and acceptance

Deploy frontend and backend together. Startup migrations add `growth_events` and `operational_alert_states` in the main DB, including fast migration mode. No existing order, Stripe integration, channel, or customer balance is changed.

Commerce checks default to enabled every 10 minutes. An explicitly saved setting takes precedence. In System Settings → Operations → Monitoring & Alerts, verify the switch and destination, run a check, inspect its system-task result, then use **Send test alert**. Successful test response means the configured service accepted the notification; verify inbox delivery separately. A missing destination or send error must fail the check. Email is configured in Profile → Settings & preferences; SMTP remains in Operations → SMTP Email.

Checks report pending top-ups older than 30 minutes, inconsistent statuses, stored enabled-channel balances below 10, and tracked balances older than 24 hours. Provider balance units are not necessarily USD, and untracked balances are reported separately. Abandoned checkouts can be overdue without indicating a broken Stripe integration. This is a signal for review, never an automatic refund or account/channel disable action.

Alert categories changing send immediately; the same categories repeat no more than hourly. A previously notified alert resolving sends one recovery. Failed sends do not advance delivery state. Jobs use the existing database lease. A crash after delivery but before saving state can cause a duplicate; delivery is not exactly once.

This in-process monitor cannot detect the entire service being down. External availability monitoring still needs an independently hosted probe. It also does not currently alert on API error-rate spikes.

## Analytics and privacy

The same settings page displays the last 30 days of browser events and authoritative backend period totals. The root-only report API accepts `days=1..90`. This is a first version of aggregate operations analytics, not cohort attribution, unique visitors, retention, or a linked conversion funnel.

Browser events: page views, registration/docs/pricing/wallet link clicks and support clicks on allowlisted product routes. Model detail paths collapse to `/pricing/model`. UTM sources are limited to google, bing, reddit, x, github, youtube and newsletter; other values collapse to `other`; absent values are `unattributed`. Source describes the current event only. No cookies, session/visitor identifiers, referrer URLs, free-text campaigns, IP addresses, accounts, API keys, prompts or responses are saved in the analytics table. The per-event random UUID only deduplicates that event. Standard infrastructure request logs remain subject to their existing policies.

Do Not Track and Global Privacy Control suppress browser events. Delivery has no retries and never blocks navigation. Browser counts can include bots and internal browsing; blockers reduce counts. The endpoint enforces a same-origin JSON POST, a 1 KB body cap, allowlisted dimensions, a two-second DB timeout, and 60 requests/minute/IP using the existing shared rate limiter. This reduces abuse but does not authenticate browser events.

Backend totals: new non-admin accounts, distinct non-admin users creating API keys, completed successful top-up orders and payers, retained consumption-log requests and active API users. These can involve different users; do not calculate conversion rates by dividing them. Pending/failed orders and checkout returns never count as completed payments. Deleted keys/accounts can reduce historical account metrics. Usage is read from LOG_DB separately and excludes known admin IDs; it may include deleted customers' retained logs and be incomplete when logging is disabled or records were purged. Test accounts are not automatically identified. No profitability or cash-versus-promotional-credit inference is made.

A daily leased cleanup task deletes events older than 90 days independently of the commerce switch (up to one daily interval before removal). Root analytics queries exclude older events immediately. Operational order data and existing API logs retain their existing retention policies.

Before release, update the live privacy notice to disclose these aggregate website metrics. Do not publish the pending legal draft while its content-logging policy placeholder remains unresolved. Its support address is now filled; current payload logging has not been changed.

## Checks

Model/controller tests cover event validation, cross-origin rejection, payload cap, event idempotence, payment completion authority, admin exclusion, distinct user counts, commerce signals, alert deduplication and recovery. Frontend tests cover private-route exclusion and UTM sanitization. Also run frontend typecheck/lint/build and relaykit independent build.

### Verification completed (2026-09-14)

- Go tests passed for model, controller, service, middleware and operation settings; relaykit builds independently.
- Frontend production build/typecheck and lint for changed files passed; five focused frontend tests passed. Repository-wide lint still fails on existing unrelated files.
- An isolated SQLite service on localhost verified migrations, browser event ingestion, retry deduplication, root-only reporting, completed manual commerce tasks, and rejection of missing notification configuration.
- Browser checks verified public footer and Wallet mailto links, the analytics table, default-enabled commerce settings and test failure feedback. A duplicate error toast discovered in QA was fixed by disabling the shared HTTP toast for the component's own error handling.
- Production SMTP acceptance and inbox delivery have not been tested. This code has not been deployed.

### Follow-up reliability review (2026-09-14)

Four additional issues were fixed after the first acceptance pass:

- SMTP now has a 30-second deadline covering TCP, TLS, the greeting, authentication, and message transfer. A silent mail server can no longer leave the monitor stuck indefinitely.
- After SMTP accepts DATA, a failed QUIT reply does not mark the message failed or provoke another alert. SMTP acceptance still does not prove inbox delivery.
- Test notifications use a separate notification-limit category, so repeated delivery tests cannot spend the operational-alert quota.
- SPA query/filter changes, hash navigation, and revalidation no longer inflate page views. Path changes and back navigation count normally; tracking remains in-memory and anonymous.

Regression checks cover stalled plain/TLS SMTP greetings, an accepted message followed by a lost QUIT reply, and page-view counting across repeated route resolution and back navigation. Relevant Go packages, relaykit independent build, frontend typecheck/build, three analytics tests and changed-file lint passed. No production mail was sent and no release was triggered.
