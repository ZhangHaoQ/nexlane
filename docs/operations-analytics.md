# Nexlane support, alerts and analytics

Support is `mailto:support@nexlane.com`, confirmed by the operator. Public footer and Wallet link to this address. The root notification preference on production was separately updated to this address; code changes still need a release.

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

## Feishu operations notifications

The `feishu_operations` leased task runs every minute when a bot destination is configured. It writes notifications to the primary database before sending. It supports an official Feishu or Lark custom bot, with optional signing. Credentials are never returned by the status API or copied into notification bodies.

Configuration precedence:

1. Set `NEXLANE_FEISHU_WEBHOOK_URL` and optional `NEXLANE_FEISHU_SIGNING_SECRET` in the deployment's secret settings. This adds Feishu alongside the root account's existing email notification method.
2. Otherwise reuse the root account's notification settings if its selected method is Webhook and the URL is an official Feishu/Lark bot URL. Existing generic webhooks remain supported. The legacy commerce poll avoids duplicating the new incident notices to the root Feishu destination.

Use HTTPS on `open.feishu.cn` or `open.larksuite.com`, with `/open-apis/bot/v2/hook/<bot-id>`. Configure any bot keyword rule to accept `Nexlane`. Requests go directly through the protected HTTP client, have an eight-second deadline, refuse redirects and check the Feishu result code as well as HTTP status. Generic Worker proxy settings do not route the dedicated operations sender. Changing environment settings requires a restart; changing the root preference takes effect on subsequent checks. Removing both configurations pauses collection and delivery; unsent rows remain stored.

| Notification | Trigger and limits |
| --- | --- |
| API credit top-up completed | Reconciles committed successful top-up records with valid completion timestamps, across providers. The first activation starts at that time, avoiding a historical flood; later runs catch up up to seven days, 250 new rows per pass. Shows the internal order ID and recorded amount without guessing currency. This excludes subscription orders. |
| Stripe payment failure | Verified `payment_intent.payment_failed` or `checkout.session.async_payment_failed` associated with a local Stripe top-up. |
| Stripe refund / dispute | Verified `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed`, associated through a known PaymentIntent link. Reports a need for review; never changes credits or refunds automatically. |
| Stripe paid but local order incomplete | A verified paid Checkout completion or asynchronous success event still has a non-successful local top-up record after the existing fulfillment handler. |
| Orders overdue / inconsistent | Pending orders exceed the configured threshold, or status and completion timestamps disagree. Abandoned checkout can cause pending warnings. |
| Upstream balances low / stale | Uses recorded provider balances and the existing commerce thresholds; it does not fetch fresh balances. Untracked balances appear in the digest, not as assumed zero balances. |
| No enabled channels | At least one channel is configured and all channels are disabled. Does not prove individual models or groups are routable. |
| Recorded API error rate | At least 20 consumption/error log records in 15 minutes, with at least 20% errors. Includes client errors and retry records; not a pure upstream outage metric. Recovery also needs at least 20 records. Suspended while consumption logging is disabled, with a separate visibility warning. |
| Background task failures | Failed task runs in the last 30 minutes, excluding the Feishu task itself. Recovery means the window is clear. |
| Monitoring incomplete | Collection failed; queued messages still attempt delivery. The alert clears after a successful check. |
| Daily digest | Once per UTC date, rolling 24-hour order totals, channel counts, and recent API log counts. Not a profitability report or external uptime probe. |

Stripe must be configured to deliver the listed event types to the existing webhook endpoint. Checkout session creation now attaches the local order reference to session and PaymentIntent metadata. Older payments without that metadata or an observed Checkout-to-PaymentIntent link may not produce refund/dispute notices. Unrelated payments in a shared Stripe account are ignored. A verified event whose notice cannot be persisted returns 503 for retry. There is no new payment processor setup and this feature does not replace the existing Stripe fulfillment logic. See [Stripe event types](https://docs.stripe.com/api/events/types), [Stripe webhook delivery](https://docs.stripe.com/webhooks), and [Feishu custom bots](https://open.feishu.cn/document/client-docs/bot-v3/add-custom-bot).

Reliability and acceptance:

- Stable event keys deduplicate repeated reconciliation and Stripe callbacks. Persistent incident state suppresses unchanged alerts for one hour and sends recovery notices. Each incident's pending transitions retain their order so an old recovery cannot overtake a newer alert.
- Each run sends up to 10 notifications, prioritizing severity while retaining incident order and pacing requests. Failures back off from one minute up to one hour and remain queued indefinitely. Sent rows are purged after 30 days; pending rows are retained. Sustained traffic above this dispatch capacity needs capacity tuning before growth.
- Delivery is at least once: a crash after Feishu accepts a message but before recording success can duplicate it. Cards show the observation time and stable event reference. Acceptance does not prove a person read it.
- On delivery failure, the task attempts an independent email to the root notification email or account email, at most once per hour after successful email submission. SMTP must already work. Database failure or total application downtime requires an external monitor.
- Root-only `GET /api/operations/feishu` exposes only configuration presence and aggregate queue status. Root-only `POST /api/operations/feishu/test` queues a deduplicated test and requests a task run; cookie-origin checks and rate limits apply. The operations settings panel refreshes every 15 seconds and distinguishes configured, queued and accepted states.
- Deploy the backend and frontend together, including the three automatic model migrations. Then configure/reuse the bot, queue a test and confirm it arrives in the intended group. Inspect task status and retry counts. SMTP fallback also needs a controlled acceptance test. No production bot delivery or deployment is implied by local tests.

Local Feishu verification (2026-09-14): root-module Go tests passed; after final notification refinements, model/service/controller/router tests passed again. Regression coverage includes duplicate and unrelated Stripe events, invalid signatures, paid-but-pending orders, first-activation reconciliation, durable retry, queue statistics, low-traffic recovery, incident ordering, official bot URL restrictions, redirect refusal and HTTP-200 business rejection. Three frontend interaction/status tests, typecheck, changed-file lint and production build passed. Tests use isolated SQLite and mocked HTTP boundaries; real Feishu receipt, SMTP fallback receipt, MySQL/PostgreSQL deployment migrations and external uptime monitoring remain unverified. This branch has not been deployed.
