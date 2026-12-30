# Pilot readiness: Tuesday 19 January 2027

Last updated 31 December 2026. Two lists: what the code does, and what only the owner or the church can do. For the full state of things, see `docs/HANDOFF.md`.

## Code

The branch `user-testing-fixes` holds everything below. The database migrations are already live, so the code can go live once the branch is merged to `main`. The final list of overnight changes is in `docs/OVERNIGHT-REPORT.md`.

### Youth

| Item | Status |
|---|---|
| Join with a one-time code, sign in, passcode reset | Done |
| Intro (`/welcome`, three steps) | Done |
| Today, My week, catch-up days | Done |
| SOAP in four steps | Done |
| Share (one day at a time, dot on days with reflections, calm catch-up days) | Done |
| Reporting (unkind, spam, worried) | Done |
| Prayer wall as sticky notes | Done |
| Campfire (youth) | Done |
| Me, history, "How long things stay" | Done |
| Animal avatars | Done |
| Delete account | Done |

### Leaders

| Item | Status |
|---|---|
| Leader Home (attention tiles, Campfire row, latest log entries) | Done |
| Plan (this week plus three, compact "Loaded" line) | Done |
| Reports | Done |
| People | Done |
| Groups | Done |
| Prayer (To check, Leaders only, Groups, All Ignite) | Done |
| Log | Done |
| Campfire (leader) | Done |
| Group leaders (role, sign-in, access rules) | Done |
| (i) pop-ups instead of long instructions | Done |

### Checks

| Item | Status |
|---|---|
| 185 unit tests, 77 database access-rule tests, 12 end-to-end flows | Done |
| Migrations `20270101000000`, `20270101000100`, `20270101000200` on the live database | Done |
| Branch pushed and merged to `main` | Not done (owner) |

### From February (not built, on purpose)

| Item | Status |
|---|---|
| Leader "view as youth" | Not done |
| Editing posts (with the safety conditions in `docs/USER-TESTING-2026-12-31.md`) | Not done |
| Earlier weeks beyond this week's catch-up | Not done |
| Dark mode | Not done |
| Daily reminder | Not done |
| Archive search | Not done |
| Weekly per-group totals | Not done |
| Offline reading | Not done |
| History links back to the reading | Not done (left out, owner's call) |

## Owner tasks

- [ ] **Create the six leader accounts:** Linda Y., Monique, Linda C., Jeremy, Jack and Joseph. Needed: emails, and last initials for Monique, Jeremy, Jack and Joseph. Decide which are full leaders and which are group leaders (README steps 7 and 8).
- [ ] **Real names for the two "Middle girls" groups**, and any other 2027 group changes. Confirm whether Senior high school boys is Years 10–11. Edit on `/leader/groups`.
- [ ] **Set the real `YOUTH_EMAIL_DOMAIN`.** Replace `youth.ignite.invalid` with a subdomain the church controls that has no mail server. Change it in Vercel (Production and Preview) and in `.env.local`.
- [ ] **Clean out the test data before real youth join.** Run `npm run demo:clean`, then remove "Lisa L." in Senior girls and her prayer request ("Parents fighting"). `demo:clean` won't remove her.
- [ ] **Switch on the retention job** (pg_cron) before 18 February. In the Supabase SQL editor:

  ```sql
  select cron.schedule('ignite-retention', '0 16 * * *', 'select public.run_retention()');
  ```

  It also removes Bible text older than 30 days.
- [ ] **Backups:** Supabase Pro (US$25 a month), or regular exports. The free plan has no backups and pauses after 7 quiet days (the daily keep-alive helps with the pausing, not the backups).
- [ ] **Consent forms** and the **parent privacy summary**. Mention the anonymous API.Bible reading count.
- [ ] **Optional: a custom domain** in Vercel. Then update Supabase's Site URL and redirect URLs (Authentication → URL Configuration).
- [ ] **Push the branch and merge to `main`.** The migrations are already live, so the code can go live straight away. Push with `git -c credential.helper= push` (see `docs/HANDOFF.md`).

## Launch week

1. **Early in the week:** push `user-testing-fixes`, check the Vercel preview, then merge to `main`. Confirm the live site loads and a leader can sign in.
2. Create the leader accounts and set group leaders. Check each can sign in and set up their authenticator.
3. Run `npm run demo:clean` and remove the "Lisa L." test data. Check People and Prayer are empty of test names. Do this before step 4: the demo logins use the current email domain.
4. Set the real `YOUTH_EMAIL_DOMAIN` in Vercel and `.env.local`, and redeploy.
5. Fix the group names on `/leader/groups`.
6. Load the first week's reading plan on `/leader/plan`.
7. Confirm consent forms are in, then add youth on `/leader/people` and hand out join codes (they last 7 days).
8. Turn on backups (or schedule exports) and the retention job.
9. **Tuesday 19 January:** youth join. Watch Reports and Prayer (To check) on leader Home through the day.
