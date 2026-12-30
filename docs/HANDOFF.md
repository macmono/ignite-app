# Hand-over: Ignite youth app (state as at 31 December 2026, late evening)

Read this first in a new session, then `README.md` (what's built, how to deploy and test), `docs/PILOT-READINESS.md` (the launch checklist) and `docs/BUILD-NOTES.md` (rules and conventions). Launch target: **Tuesday 19 January 2027, to all of Ignite**.

The latest work is on the branch `user-testing-fixes`, not yet merged to `main`. The migrations it needs are already live, so the code can go live as soon as it's merged.

## Where everything is

| What | Where |
|---|---|
| Code | `C:\Users\jay.yu\dev\ignite-app` (kept outside OneDrive on purpose) |
| GitHub | https://github.com/macmono/ignite-app (private, personal account) |
| Live site | https://ignite-seven-psi.vercel.app (Vercel Hobby, Sydney `syd1`; project `monorun/ignite`) |
| Database | Supabase project `juxzifptontttyuxgdwb` (Sydney, free plan), linked in `supabase/` |
| Bible text | NIV through API.Bible (free Starter plan), key in `.env.local` and Vercel |
| Roadmap doc | https://claude.ai/artifact/UhSPNJL6AD41otNXK3X18N (has a "Build status" section) |
| Prototype | https://claude.ai/artifact/848wH1pLdvsJwa8h21dQ8U; design review and design system in the OneDrive folder `Desktop\Claude\Youth Group App\docs` |

## State of play

- The whole launch version is built: Join, Today, SOAP, Share, reporting, Prayer, Me, delete account, passcode reset, intro, animal avatars, Campfire; leader Home, Plan, Reports, People, Groups, Prayer, Log, Campfire; group leaders. All screens are listed in the README. The live site (`main`) still runs the 30 December code until `user-testing-fixes` is merged.
- Tests: 185 unit (`npm test`, vitest), 77 database access-rule (`npm run test:db`), 12 end-to-end flows on a phone-sized browser (`e2e/launch-flows.spec.ts`).
- Bible: **NIV only** (the owner's decision: no fallback translation). Stored passages are refreshed after 14 days and deleted after 30 (API.Bible Terms §11). Every reading reports a FUMS view (`src/components/fums-view.tsx`, Terms §3.3). Citation "Scripture via API.Bible" plus `/copyright`. The free plan allows 5,000 requests a month. If the text can't be fetched, the reading screen says so.
- The API.Bible key was regenerated on 30 Dec; the old one is revoked. The new one is in `.env.local` and Vercel (Production and Preview).
- Vercel deploys automatically from GitHub `main`; other branches get preview links on the same database.

## Data in the live database now

- **Demo data is still there, at the owner's request**: DemoSam, DemoLiam, DemoAiden (consent lapsed), DemoGrace, and a demo leader, plus sample posts and prayers. Logins are in `.demo-secrets.json` (git-ignored). **Run `npm run demo:clean` before any real young person joins.**
- **Not demo, but test data: "Lisa L." in Senior girls**, with a prayer request such as "Parents fighting". `npm run demo:clean` won't remove it. **Delete it by hand before launch**, along with running `npm run demo:clean`.
- Real: the owner's leader account (Jay Y., `jayyu1@hotmail.com`, authenticator set up); the 7 groups of 2026; this week's reading plan (week of 28 Dec).

## Migrations applied to the live database on 31 December

- `20270101000000`: the `group_leader` role.
- `20270101000100`: group leaders and avatars (the `avatar` column, checked against the list of 10 animals).
- `20270101000200`: each post remembers its reading day.

Nothing is waiting to be applied. Migrations must always go live *before* the code that reads them.

## Group leaders (decided 31 December)

A `group_leader` is an adult who helps in one fellowship group. They can:

- use the youth app in their own group;
- see every "Leaders only" prayer request and reply to it;
- reply in their own group;
- sign in with email, passcode and an authenticator app.

They aren't counted in the Campfire, have no console, and see no reports. Full leaders (`role = 'leader'`) stay the admins.

**To add one** (README step 8): invite them in Supabase (Authentication → Users → Invite user); insert into `members` with `role = 'group_leader'` and their `group_id`; then name them as that group's leader on `/leader/groups`, so youth see "Leaders: …".

## Built on 31 December, overnight (branch `user-testing-fixes`)

One commit each. The final list is in `docs/OVERNIGHT-REPORT.md`; the feedback they answer is in `docs/USER-TESTING-2026-12-31.md`.

- `9f54cc8` Prayer wall as sticky notes.
- `d99b878` Instructions cut down to (i) pop-ups (`src/components/info-tip.tsx`).
- `4b4d680` Leader Home: Campfire as a quiet row.
- `01f4fe6` Plan: first verse as one compact "Loaded" line.
- `a8b4450` Share: a dot on days with reflections, calm catch-up days.

## This laptop: things that will trip you up

- **Tools:** Node is a portable install at `C:\Users\jay.yu\tools\node`, and git is at `C:\Program Files\Git\cmd`. Neither is on the app's PATH, so start shell commands with `$env:Path = "$env:USERPROFILE\tools\node;$env:ProgramFiles\Git\cmd;$env:Path"`. There's no Python and no Docker.
- **Pushing to GitHub:** the work laptop blocks Git Credential Manager's sign-in. Push with `git -c credential.helper= push` in a Terminal tab; the owner types `macmono` and pastes a fine-grained token (Contents: read/write on ignite-app only). **One commit, the hand-over note, may still be waiting to be pushed:** check `git status -sb`.
- **Commits:** the author email must stay `84515235+macmono@users.noreply.github.com` (set in the repo config). That's the owner's choice, and it matches Vercel Hobby's author check.
- **Text encoding:** Windows PowerShell 5.1 corrupts UTF-8 when it rewrites files (‘ – ’ turn into `â€`). Edit with the editor tool, or read and write with `[IO.File]` and `UTF8Encoding($false)`.
- **Vercel settings:** to replace a variable, use `vercel env add NAME production --sensitive --force --confirm-name NAME` with the value piped in. `env rm --yes` no longer works for agents.
- **Supabase:** `npx supabase db push --remote --yes` and `npx supabase db query --remote [--read-only] "…"` both work. `supabase test db` needs Docker, so use `npm run test:db` instead.
- **End-to-end tests:** run `npm run demo:seed` (already done), then clear the 5-try lock with `npx supabase db query --remote --yes "delete from public.join_attempts"`, then `npm run build` and `npx playwright test`. For the live site, set `$env:E2E_BASE_URL = "https://ignite-seven-psi.vercel.app"` first.
- **Next.js 16:** it keeps visited pages hidden in the page for instant Back, so tests must count only visible elements (the `seen()` helper). After a mutation that redirects elsewhere, call `revalidatePath` on the target page. Read `node_modules/next/dist/docs/` before using an API.

## Waiting on the owner or the church

The main list is `docs/PILOT-READINESS.md`. In short:

- [ ] The other six 2027 leaders: Linda Y., Monique, Linda C., Jeremy, Jack, Joseph. Needed: their emails, and last initials for Monique, Jeremy, Jack and Joseph. Each account is created in Supabase (Add user, auto-confirm), then marked as a leader via SQL. See the README.
- [ ] Real names for the two "Middle girls" groups, and 2027 group changes. Confirm whether Senior high school boys is Years 10–11.
- [ ] Replace the placeholder `YOUTH_EMAIL_DOMAIN` (`youth.ignite.invalid`) before real youth join: a subdomain the church controls, with no mail server.
- [ ] Supabase Pro (US$25 a month), or regular exports: the free plan has no backups and pauses after 7 quiet days.
- [ ] Switch on the nightly retention job with pg_cron before 18 Feb (`select cron.schedule('ignite-retention', '0 16 * * *', 'select public.run_retention()');`). It also removes Bible text older than 30 days.
- [ ] Approvals and the consent forms in the roadmap countdown, and the privacy summary for parents (mention the anonymous API.Bible reading count).
- [ ] Optional: a custom domain in Vercel, then update Supabase's Site URL and redirect URLs (currently the vercel.app address).
- [ ] Run `npm run demo:clean`, and remove the "Lisa L." test data, before real youth join.
- [ ] Push `user-testing-fixes` and merge it to `main`.

## Review fixes (30 December 2026, late)

- **Join and reset lock:** counted per device (an `ig_device` cookie, 5 wrong tries) and per address (40), so one room on church wifi isn't locked out by a few typos. The address comes from Vercel's own headers (`src/lib/attempts.ts`). Leaders can press "Clear the Join lock" on People; it's recorded in the action log.
- **Supabase sign-in limit** raised to 300 per 5 minutes in the dashboard (Authentication → Rate Limits), because every sign-in reaches Supabase from Vercel's servers, so they all share one limit.
- **Keep-alive:** a daily Vercel Cron calls `/api/keep-alive` (18:00 UTC) so the free database doesn't pause. It needs `CRON_SECRET` in Vercel, which is set for Production. There are still no backups without Supabase Pro.
- **Content-Security-Policy** in `next.config.ts`. It allows `pkg.api.bible` and `fums.api.bible` for the API.Bible usage report.
- **API.Bible:** after a failed fetch, that passage isn't tried again for 5 minutes (`src/lib/backoff.ts`; kept in memory on each server).
- **Reports:** leader Home warns when one person makes 3 or more unkind or spam reports since yesterday. "Passed to another leader" is now saved (`reports.passed_by`, `passed_at`).
- **Retention:** the nightly job (still to be switched on) also deletes reading days older than 12 months and codes 30 days after they're used or expire.
- **Lapsed consent:** Group, Prayer and the end of SOAP show "Posting is paused…" up front (`my_consent_current()`), instead of an error after pressing Send.
- **Phone layout:** the leader menu is five tabs (it overlapped before), People rows stack, and the Plan challenge box has two lines.

## Leader view redesign (31 December 2026)

- **Phone navigation:** a fixed, slightly see-through tab bar at the bottom (the youth tabs match). At most 5 tabs: a new feature opens from Home or a section, or the last tab becomes "More". Sign out is at the bottom of leader Home only.
- **Home:** a compact row of 5 attention tiles, the frequent-reporter alert, and the latest 8 log entries. Everything else is in the new searchable, filterable **/leader/log** (`?q=`, `?cat=`, `?page=`).
- **Reports:** "Recently decided" is grouped by day, one sentence per decision; steps and notes open with "Steps and note".
- **People:** group by fellowship group, leader, or A–Z. The new **/leader/groups** screen lets leaders create, rename and reorder groups, set leaders, move youth, and retire or restore groups. Names only need to be unique among active groups, and groups can't be deleted, only retired. Each step is logged.
- **Prayer (leader):** sections To check, Leaders only, and All groups (pray along, reply). Leaders can edit or delete their own replies, shown as "(edited)" to youth; the earlier text is kept in the action log.
- Database tests: 46. Unit tests: 157.

## Reading and campfire (31 December 2026)

- **SOAP:** leaders can add an optional "Question for today" per day in Plan (`reading_plan.question`). It shows first, as "From your leaders", under "Need a nudge? Try a question". The general questions now fit their steps. Steps O, A and P can show the whole passage with the chosen verse highlighted.
- **Catch-up:** past days this week (Monday to yesterday) in My week open `/today/read?day=…`, and finishing marks that day. The database allows any day this week, plus yesterday.
- **Campfire:** `campfire_week()` returns only a fire size (0–3) per active group with joined youth, plus Ignite. There are no counts or names, and groups stay in their usual order. Every group shows its fire, whatever its size (the owner's choice). The fire card on Today links to `/campfire`; leaders reach `/leader/campfire` from Home.
- Database tests: 59. Unit tests: 179.

## Known small gaps

- The "From February" features in the roadmap aren’t built yet: earlier weeks (catch-up works within this week), dark mode, reminders, archive search, per-group weekly totals, leader "view as youth", editing posts. The Campfire itself is built.
