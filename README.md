# Ignite youth app

A web app (PWA) for the Ignite youth group at Cabramatta Baptist Church: daily Bible reading with SOAP, group encouragement and prayer, with leader tools and safety built in. Launch target: Tuesday 19 January 2027.

Design, prototype and roadmap live in the project folder on OneDrive (`Desktop\Claude\Youth Group App`) and at:

- Prototype: https://claude.ai/artifact/848wH1pLdvsJwa8h21dQ8U
- Roadmap: https://claude.ai/artifact/UhSPNJL6AD41otNXK3X18N

## What's built so far

| Area | Status |
|------|--------|
| Database schema, access rules (row-level security) and server functions | `supabase/migrations/20261230000000_init.sql` |
| Access-rule tests (16, pgTAP) | `supabase/tests/database/access_rules.test.sql` |
| Leader sign-in with two-step verification, and first-time setup | `/leader/sign-in`, `/leader/two-step` |
| People: add a member after consent, one-time join codes, passcode reset codes | `/leader/people` |
| Youth Join (code → confirm → username and passcode), 5-try lock | `/join` |
| Youth sign-in, welcome and home-screen tip | `/sign-in`, `/welcome` |
| Code and validation unit tests (35) | `src/lib/*.test.ts` |

Next: Today and SOAP, then Group, Prayer and reports (build weeks 1 and 2 in the roadmap).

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
