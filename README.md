# Ignite youth app

A web app (PWA) for the Ignite youth group at Cabramatta Baptist Church: daily Bible reading with SOAP, group encouragement and prayer, with leader tools and safety built in. Launch target: Tuesday 19 January 2027.

Design, prototype and roadmap live in the project folder on OneDrive (`Desktop\Claude\Youth Group App`) and at:

- Prototype: https://claude.ai/artifact/848wH1pLdvsJwa8h21dQ8U
- Roadmap: https://claude.ai/artifact/UhSPNJL6AD41otNXK3X18N

## Live site

**https://ignite-seven-psi.vercel.app** — Vercel Hobby (free), Sydney region (`vercel.json`), database on Supabase in Sydney. All 10 end-to-end flows pass against it.

Code: **https://github.com/macmono/ignite-app** (private). Vercel deploys from it automatically:

- a push to `main` updates the live site
- a push to any other branch gets its own preview link (same database: be careful with test data)

From this laptop, pushes use a fine-grained GitHub access token (Contents: read and write on this repo only), because the work laptop blocks Git Credential Manager's browser sign-in. A manual deploy still works too: `npx vercel deploy --prod --yes`.

Settings live in Vercel (Project → Settings → Environment Variables) for Production and Preview: the same five as `.env.local`. Keep `CODE_PEPPER` identical everywhere, or codes issued in one place won't work in another.

## What's built (launch version, 30 December 2026)

Everything in the roadmap's "At launch" column works end to end against the Sydney project.

| For | Screen | What it does |
|-----|--------|--------------|
| Youth | `/join`, `/sign-in`, `/reset`, `/welcome` | Join with a one-time code (5-try lock), sign in, reset a passcode with a leader's code, home-screen tip |
| Youth | `/today`, `/today/read` | Today's passage (NIV, via API.Bible), My week (3 of 7, no streaks), youth-night challenge; SOAP in four steps; only the date is saved; share to your group |
| Youth | `/group`, `/group/report` | This week's posts in your group, replies, "Praying" names (never counts), report (unkind/spam hide at once; "worried" stays up and alerts leaders) |
| Youth | `/prayer` | Ask for prayer: my group, leaders only, or all of Ignite (leader checks first); Praying names; answered/archive; "Need help?" |
| Youth | `/me`, `/me/history`, `/me/delete` | Reading days, history of reading/posts/prayers, what we keep, sign out, delete account and data |
| Leaders | `/leader/sign-in`, `/leader/two-step` | Passcode + authenticator app (two-step verification required for any leader access) |
| Leaders | `/leader` | Needs attention: urgent concerns, reports, prayer checks, consent due, expired codes; action log |
| Leaders | `/leader/plan` | This week and the next three. Set each day's passage (NIV fetched from API.Bible and stored for up to 30 days, as its terms allow), challenge and talk line |
| Leaders | `/leader/reports` | Reports grouped per item; restore/remove; welfare concerns need steps and a note; own posts locked |
| Leaders | `/leader/people` | Add a member after consent, join codes, passcode reset codes |
| Leaders | `/leader/prayer` | Tabs: To check (approve all-of-Ignite requests), Leaders only (reply), Groups, All Ignite |
| Group leaders | youth screens | The youth app in their own group, plus "Leaders only" on Prayer with replies; email + passcode + authenticator |
| Everyone | `/manifest.webmanifest` | Installable to the home screen (flame icon) |

Built earlier than planned: all-of-Ignite prayer requests with leader approval (the roadmap had them for February).

Not built (From February in the roadmap): group campfire bar, earlier weeks, dark mode, daily reminder, archive search, weekly per-group totals, the nightly 30-day archive schedule (the function exists; switch it on in pg_cron), offline reading.

## Tests

| Command | What | Result on 30 Dec |
|---------|------|------------------|
| `npm test` | 179 unit tests (codes, join lock, Bible backoff, validation, dates, Bible references, feeds, reports, prayer rules) | pass |
| `npm run test:db` | 59 database access-rule tests against the linked project, rolled back | pass |
| `npm run demo:seed` then `npm run build` then `npm run e2e` then `npm run demo:clean` | 10 end-to-end flows on a phone-sized browser (join, SOAP, share, praying, report and restore, welfare concern, all-of-Ignite prayer, Me, 375 px layout, delete account, install) | pass |

**`npm run verify`** runs all of the above in order (types, lint, unit, database, build, end-to-end) and stops at the first failure. Add `-- --screens` for phone screenshots of every main screen (`npm run screens`, saved to `test-results/screens/`). The end-to-end tests use port 3100 and screenshots use 3200.

Demo accounts (`npm run demo:seed`) are four youth and one leader with a test authenticator; logins go to `.demo-secrets.json` (git-ignored). `npm run demo:code` prints the demo leader's current code. Always run `npm run demo:clean` afterwards.

## One-time setup (about 30 minutes)

You need: a Supabase account (free to start; switch to Pro before launch) and, for hosting later, a Cloudflare account.

1. **Create the Supabase project** in the **Sydney** region. Note the project URL and keys (Project Settings → API).
2. **Lock down sign-up** (Authentication → Sign In / Providers):
   - Turn **off** “Allow new users to sign up”. Youth accounts are created only by the Join flow; leaders are invited.
   - Keep the Email provider on. “Confirm email” can stay as it is: Join creates accounts already confirmed.
3. **Turn on two-step verification** (Authentication → Multi-Factor): enable **TOTP (App Authenticator)**.
4. **Settings file**: copy `.env.example` to `.env.local` and fill in every value. Never commit `.env.local`.
5. **Create the database** (from this folder):

   ```powershell
   npx supabase login
   ```

   ```powershell
   npx supabase link --project-ref YOUR-PROJECT-REF
   ```

   ```powershell
   npx supabase db push
   ```

6. **Add the fellowship groups** (Supabase → SQL editor), with the real names:

   ```sql
   insert into public.groups (name, sort) values ('Year 7–8', 1), ('Year 9', 2), ('Year 10', 3), ('Year 11–12', 4);
   ```

7. **Add the first leader**: Authentication → Users → **Invite user** with their email. After they accept, in the SQL editor:

   ```sql
   insert into public.members (auth_user_id, role, first_name, last_initial)
   select id, 'leader', 'Josh', 'P' from auth.users where email = 'leader@example.org';
   ```

   They then sign in at `/leader/sign-in` and set up their authenticator app. Repeat for the coordinator.

8. **Add a group leader** (an adult who uses the youth app in their own fellowship group, sees every "Leaders only" prayer request and can reply, but has no leader console). Invite them the same way, then:

   ```sql
   insert into public.members (auth_user_id, role, first_name, last_initial, group_id, joined_at)
   select u.id, 'group_leader', 'Monique', 'X', g.id, now()
   from auth.users u, public.groups g
   where u.email = 'monique@example.org' and g.name = 'Junior girls (Years 7–8)';
   ```

   Then name them as that group's leader on `/leader/groups` so youth see "Leaders: …". They sign in at `/leader/sign-in`, set up an authenticator app, and land on Today. Full leaders (the console) stay `role = 'leader'`.

## Everyday commands

```powershell
npm run dev
```

```powershell
npm test
```

```powershell
npm run typecheck
```

```powershell
npm run build
```

Access-rule tests need Docker (local database) or a linked project:

```powershell
npx supabase test db
```

## How the safety rules are enforced

- **The database decides who sees what.** Every table has row-level security; with no matching rule, access is denied. Pages and actions also check, but they're not the last line.
- **Leaders count as leaders only after two-step verification** (`is_leader()` requires `aal2`).
- **Codes**: only a keyed hash is stored; the plain code is shown to the leader once. Join codes last 7 days, reset codes 1 day; issuing a new one cancels the old. Five wrong tries per device in 15 minutes locks Join.
- **No real email for youth**: their login is `username@YOUTH_EMAIL_DOMAIN`, a domain with no mail server.
- **Reports** hide the item at once through a database trigger (welfare concerns stay visible), are grouped per item, and can't be decided by the leader they're about. They're kept after accounts are deleted.
- **Consent**: posting pauses automatically 12 months after the last recorded form.
- **The secret key** (`SUPABASE_SECRET_KEY`) is used only in `src/lib/supabase/admin.ts`, for Join and passcode resets.
- **Helpers stay private**: the functions the access rules use live in a `private` schema the web API doesn't expose.
- **Security advisor** (`npx supabase db advisors --remote --type security`): expect exactly 5 warnings, all intended. `add_member`, `create_member_code`, `decide_reports` and `join_code_status` refuse anyone who isn't a verified leader, and `delete_my_account` acts only on the caller's own account. Investigate anything else it reports.

## Running the access-rule tests without Docker

`npx supabase test db` needs Docker. Without it, this runs the same test file against the linked project. It rolls back, so no data is left behind:

```powershell
.\scripts\test-db-remote.ps1
```

Built with Next.js 16 (App Router, Cache Components). Read `node_modules/next/dist/docs/` before changing framework code: APIs differ from older versions.
