# Threat model

What Minito protects, from whom, and where each claim is enforced and tested. A claim with no
test next to it is a claim to be skeptical of, so the last column matters most.

## Assets

| Asset | Why it matters |
| ----- | -------------- |
| The AI budget | Every breakdown costs money. An open endpoint is an open wallet |
| Users' task text and plans | Tasks describe people's lives: health, money, work, family |
| Sessions | A stolen session reads a user's history and can delete their account |
| The output contract | The app renders what the model returns; a broken contract is a broken screen |
| Service credentials | The service role key bypasses RLS; provider keys spend money |

## Trust boundaries

```
 untrusted                 │ semi-trusted             │ trusted
───────────────────────────┼──────────────────────────┼──────────────────────────────
 the app, its storage,     │ PostgREST + RLS          │ Edge Functions (service role)
 anything sent over HTTP,  │ (anon / authenticated)   │ Postgres functions with
 the model's output        │                          │ SECURITY DEFINER
```

The model sits outside the trust boundary in both directions. User text sent to it is fenced as
data. Its reply is validated as untrusted input on the server and again in the app.

## Threats and controls

| # | Threat | Control | Evidence |
| - | ------ | ------- | -------- |
| T1 | **Budget drain by concurrency.** Many parallel requests all pass a count-then-write limit | `consume_quotas` locks every counter a request needs, in a fixed order, then charges all of them or none | `database.test.mjs`: 60 concurrent calls grant exactly 20 on a shared budget, the 40 refused are charged nothing, and calls naming the same budgets in opposite orders do not deadlock |
| T2 | **Budget drain by account cycling.** Delete the account, sign up again, repeat | Quota counters live in `rate_limits`, which has no link to `auth.users`; budgets for the device, the network and the whole system apply across accounts | `database.test.mjs`: counters survive account deletion; `quota.test.ts` |
| T3 | **Spending someone else's quota.** A client calls the quota function with another user's identifier | The function is executable only by `service_role` | `database.test.mjs`: anon and authenticated get `42501` |
| T4 | **Anonymous AI use** | `break-task` requires a user JWT verified by Auth. The anon key gets `401` before any work. A guest has such a JWT, and tighter limits | `handler.test.ts`: no quota, moderation or model call without a user |
| T5 | **Prompt injection that escapes the data fence** | Every `<` and `>` in user text becomes a look-alike character, so no tag can be written, however it is nested or spaced | `pipeline.test.ts`: nested and spaced tag attacks leave exactly one fence |
| T6 | **Prompt injection that stays inside the fence** | The Rules layer declares fenced text inert. The output must match a strict schema, so a successful injection still yields only a short, schema-valid plan | `pipeline.test.ts`: contract and repair tests |
| T7 | **Hostile model output** reaching the UI | Server-side zod validation, one repair, then a deterministic plan. The app re-validates every step (`normalizeSteps`) | `pipeline.test.ts`, `breakTask.test.ts`, `breakdownSteps.test.ts` |
| T8 | **Reading other users' data** | RLS on every table. `task_breakdowns` is owner-only; `tasks` and `rate_limits` have no client policies at all | `database.test.mjs`: cross-user select, insert, update and delete |
| T9 | **Tampering with telemetry or scoring others' plans** | `tasks` is closed to clients. Feedback goes only through `submit_breakdown_feedback`, which matches the row by request id **and** `auth.uid()` | `database.test.mjs`: a foreign request id scores nothing |
| T10 | **Colliding feedback ids** | The server issues `request_id`, and it is unique in `tasks` | `database.test.mjs`, `handler.test.ts` |
| T11 | **Search-path hijacking** of privileged functions | Every function in `public` pins `search_path`, and the privileged ones pin it to empty | `database.test.mjs`: a schema-wide check fails on any function without one |
| T12 | **Supabase default grants** re-opening what a migration meant to close | Migrations revoke from `anon` and `authenticated` explicitly, not only from `PUBLIC` | `bootstrap.sql` reproduces Supabase's default grants. Deleting the explicit revoke makes two tests fail (checked by hand) |
| T13 | **Sensitive text in logs or analytics** | Task text is stored only as an HMAC. Logs carry ids, counts and durations. Validation messages are rewritten so they never quote model output. Provider error bodies are truncated | `handler.test.ts`: neither the stored record nor the logs contain the task; `pipeline.test.ts`: issues never quote the model's value |
| T14 | **Session theft or tampering on the device** | XChaCha20-Poly1305 (AEAD) with a fresh key and nonce per write; the key lives in the Keychain or Keystore. Associated data binds the ciphertext to its storage slot and key id, so an altered, truncated or relocated blob fails to decrypt and is discarded. Sessions in the earlier AES-CTR formats are never trusted | `secureSessionStorage.test.ts`: flipped ciphertext and tag bits, truncation, a changed nonce, a copied slot and a swapped key id are all rejected |
| T15 | **Losing the session through a crash or a race** between the two stores | Ordered writes, where the envelope names its own key, plus the Supabase client's process lock | `secureSessionStorage.test.ts`: a crash at each step leaves a readable session |
| T16 | **Mass sign-out during an Auth outage** | Only a token that Auth rejects yields `401`. An unreachable Auth yields `503` | `supabase.test.ts`, `handler.test.ts` |
| T17 | **Harmful content**, or using up the moderation service so that it goes unchecked | OpenAI moderation, with safety ranked above quota. A request that is out of budget is still moderated, up to 20 an hour per account and 200 per network, so no account can call the service without limit. A deployment without a moderation key refuses to serve unless it opts out explicitly | `handler.test.ts`, `moderation.test.ts` |
| T18 | **Leaked credentials in the repository** | gitleaks scans the full history in CI. Known placeholder values are allowlisted by fingerprint | CI `secrets` job |
| T19 | **Keeping data without a purpose** | IP hashes and guest ids were dropped once nothing used them. Telemetry has a 90-day retention job. Export and deletion cover every owned row | `database.test.mjs`: dropped columns and cascade tests |
| T20 | **Anyone triggering or probing the alert function** | It requires its own secret, compared in constant time, and returns only rule names. The snapshot function and the alert state are closed to clients | `ops-alerts/handler.test.ts`, `database.test.mjs` |
| T21 | **Attaching a planner task to someone else's project** | A composite foreign key `(project_id, user_id)` on top of RLS | `database.test.mjs`. Replacing the composite key with a plain one makes the test fail (checked by hand) |
| T22 | **Overwriting another user's planner row with an upsert** | Upserts are subject to the update policy on the existing row | `database.test.mjs` |
| T23 | **A stale or badly clocked device overwriting newer edits** | A trigger skips older writes and clamps device clocks to server time plus one minute | `database.test.mjs` |
| T24 | **Replaying a captured Apple identity token** | Each sign-in creates a fresh 256-bit nonce from the platform CSPRNG. Apple embeds its SHA-256 in the token, and Supabase compares it with the raw nonce the app sends | `appleAuth.test.ts`, `authRepository.test.ts` |
| T25 | **A tampered session silently becoming a different session** | Authentication failure is never repaired or partially used: the blob and its key are deleted, and the user signs in again | `secureSessionStorage.test.ts` |
| T26 | **Guest farming.** Reinstall for a fresh allowance, or invent a new device id per request | The guest limit follows the hashed device id, which outlives a reinstall. Invented devices still share the network budget, all guests share a daily system budget below everyone's, and a guest who names no device gets 10 an hour per network | `quota.test.ts`, `deviceId.test.ts`, `handler.test.ts` |
| T27 | **One person's activity shown to the next on a shared phone** | Focus history and the unfinished session are stored per account, and removed with it | `accountStore.test.ts`, `sessionStore.test.ts` |
| T28 | **Using the cost ceiling to switch everyone off.** One source spends the daily system budget, and nobody gets a plan | One address can spend a tenth of it at most, guests half; the alert `system_quota` pages at 80%. Many addresses together still can: closing that needs CAPTCHA on sign-up and platform attestation | `quota.test.ts`, `ops-alerts/rules.test.ts` |
| T29 | **Sending the model more about a person than they agreed to** | The prompt has no place for a name, and the handler never reads the profile. Until v3 it did send the display name, while the consent text said it did not. The app sends nothing without permission | `unstickStep.test.ts`, `breakTask.test.ts`; the authenticated user passed to the handler carries only an id and whether it is a guest |
| T30 | **Password reset as a way in, or as a way to learn who has an account** | The app says the same whether or not the address has an account. The code is proved on a separate in-memory client, so it opens nothing until the new password is saved, and saving it signs out every other session. Guessing a code is held back by Auth's own rate limits and its short life | `authRepository.test.ts` |
| T31 | **Usage measurement turning into a diary of a person, or a way to fill the database** | An event is one of seven names, a time and one of three sources; the table has no column for text, and `record_usage_events` drops any other name. It writes for the caller only, takes at most 50 events at once and stops at 5000 per account. Rows go after 90 days and with the account, are part of the export, and one switch in the app stops them | `database.test.mjs`: a task's text cannot get in, nobody writes for another person, the ceiling holds; `usageEvents.test.ts` |

## Accepted risks

These are known, deliberate and documented. Each has a trigger for when it should be revisited.

| Risk | Why it is accepted | Revisit when |
| ---- | ------------------ | ------------ |
| **Quota and moderation fail open** | A database or safety-service hiccup should not lock out someone who is struggling to start. The provider account's spend limit is the hard backstop | Spend limits are unavailable, or the app serves minors |
| **Fixed quota window** | At a window boundary, up to twice the limit can pass in a short burst. One row and one statement per identifier is worth that | Abuse shows up at window boundaries in Q6 |
| **Client IP is best-effort** | When the platform's own `cf-connecting-ip` is missing, the fallbacks (`x-real-ip`, the first `x-forwarded-for` hop) can be caller-supplied, so a network budget can be named by someone other than its owner. Budgets are charged only for requests that will be served, so emptying someone else's takes many accounts and real model calls. No tight limit depends on the address | The network budget becomes the main defense |
| **The device id is a claim** | The client computes it, so a script can invent one. That buys only what T26 leaves: a share of the network and guest budgets. Proving that a request comes from a real install needs Play Integrity and App Attest | The guest system budget is reached on ordinary days, or `guestNetworkHour` limits fill while `guestDeviceDay` stays flat |
| **A lost phone loses a guest's data** | A guest has no credential to come back with. The app says so where it matters and offers an account from the home screen. Unreachable guest accounts are deleted after 90 days without use | Guests report losing plans they expected to keep |
| **No nonce on Google ID tokens** | The free native Google Sign-In API cannot set one. The tokens are short-lived and bound to the app's client ID | Moving to Android Credential Manager, which accepts a nonce |
| **Plans are kept in telemetry** | Judging a prompt version means reading what it produced. The rows are closed to clients, exported on request, deleted with the account, and expire after 90 days | A plan could identify a person more than its task hash can |
| **Last write wins in the planner** | Concurrent edits to the same row from two devices resolve by edit time, not by merging fields. A planner row is a title or a checkbox, so a merge would not add much | Planner items gain richer fields |
| **Moderation needs OpenAI even with Gemini** | One moderation implementation, applied whichever model writes the plan. Gemini stays off until the consent text names Google | A second provider's moderation is needed |
