# Build notes: conventions for everyone working on Ignite

Read this before changing code. It is short on purpose.

## Product rules that are never traded away
- No open sign-up. No private messages. No like, view or follower counts, streaks, leaderboards or endless feeds. "Praying" shows **names**, never a number.
- Private SOAP notes stay in the young person's paper notebook. The app stores only reading **dates** and what people choose to post.
- One report hides a post or reply at once (database trigger). "I'm worried about this person" is different: urgent for leaders, and the post **stays visible**.
- A leader never decides a report about their own post (database enforces it).
- Say who will see something **before** it's posted.
- "Need help?" (000, Kids Helpline 1800 55 1800, "this app isn't watched all the time") appears on Prayer and Me only: use `<HelpBox />`.
- Bible text: the NIV through API.Bible (free Starter plan, non-commercial; 5,000 requests a month). Show "NIV" after each passage with "Scripture via API.Bible" and a link to /copyright. Stored text must be refreshed within 30 days (`src/lib/scripture.ts` refreshes after 14). Every screen that shows the text must report it with `<FumsView token=… />`. The key stays on the server.
- Plain, warm words at about Year 7 reading level. "Welcome back", never "you broke your streak".

## Next.js 16 (this is NOT the Next.js in your training data)
- Read the guide in `node_modules/next/dist/docs/` before using an API. Cache Components is on.
- Anything that reads cookies, the session, `searchParams` or the clock must render **inside `<Suspense>`**. Pattern: a page exports a component that returns `<Suspense fallback=…><Content /></Suspense>`, and `Content` is async and does the reads. See any placeholder page.
- Don't call `Date.now()` or `new Date()` while rendering (lint rule `react-hooks/purity`); use `src/lib/dates.ts` helpers in actions, or work it out in SQL.
- Forms: Server Actions + `useActionState` in a small client component. After a mutation call `refresh()` from `next/cache`. The error-page prop is `retry` (not `reset`).
- Run `npx next typegen` after adding routes (typed `PageProps`).

## Security, every time
- Every page **and** every Server Action calls `requireYouth()` or `requireLeader()` from `src/lib/auth.ts` first. The layout is not a security check.
- Use `supabaseServer()` (acts as the signed-in person; access rules apply). `supabaseAdmin()` bypasses the rules: only for Join and passcode resets. Never send its results to the browser unfiltered.
- Validate every input with Zod (`src/lib/validation.ts` has shared schemas; add yours beside your feature).
- Never trust IDs or state from the browser for authorisation: the database rules decide.
- Database changes go in a **new** migration file in `supabase/migrations/` with a later timestamp. Never edit an applied migration. If you think you need one, say so in your report instead (the lead merges and applies them).

## Database at a glance (see `supabase/migrations/` for the truth)
- `members` (youth and leaders; `display_name` is "First L."), `groups`, `group_leaders`, `consents`.
- `people` view: id, display_name, role, group_id of the people you're allowed to see (your group + leaders; leaders see all). Use it for author names.
- `reading_plan(day, passage_ref, challenge, talk)`, `passages(ref, translation, verses jsonb [{n, text}])`, `reading_days(member_id, day)`.
- `posts`, `replies`, `post_praying` / `prayer_requests(audience group|leaders|all, status waiting|active|answered|archived)`, `prayer_replies` (leaders only), `prayer_praying`.
- `reports(target_type post|reply|prayer, target_id, reason unkind|spam|worried, …)`: insert one; the trigger fills in the rest and hides the item. Leaders decide with `rpc('decide_reports', {p_target_type, p_target_id, p_decision restored|removed|closed|passed, p_steps, p_note})`.
- Leader RPCs: `add_member`, `create_member_code`, `join_code_status`, `review_prayer(p_id, p_to_all)`, `log_plan_change(p_detail)`. Youth RPC: `delete_my_account()` (returns the auth user id to delete with the admin client).
- Types: `src/lib/database.types.ts` (regenerate with `npx supabase gen types --lang typescript --schema public --remote > src/lib/database.types.ts`).

## UI
- Styles live in `src/app/globals.css` (Warm Sunrise tokens and shared classes: `page`, `card`, `soft`, `btn-primary`, `btn-secondary`, `btn-link`, `chip-btn` with `aria-pressed`, `field`, `error`, `success`, `m`, `tag`, `quote`, `verse`, `reply`, `step-dots`, `week`, `attention`, `alert-card`, `dashed`, `list`, `avatar`). Don't edit globals in feature work: add a CSS Module next to your page if you need more.
- Icons: `<Icon name="…" />` from `src/components/icon.tsx`. No emoji as icons.
- Accessibility: visible labels on every input, errors with `role="alert"`, 44 px targets, `aria-pressed` on toggles, `aria-current` on navigation, works at 375 px wide, respects reduced motion.
- The clickable prototype (OneDrive project folder `prototype/index.html`, or https://claude.ai/artifact/848wH1pLdvsJwa8h21dQ8U) is the visual spec. Match its wording and flow.

## Testing
- `npm test` (Vitest) for pure logic, `npm run typecheck`, `npm run lint`, `npm run build`. All must pass before you finish (`npm run verify` runs them all).
- `npm run test:db` runs the database access-rule tests against the linked project (rolled back).
- Demo accounts (already seeded on the shared project; don't run `demo:clean`): logins in `.demo-secrets.json` in the main checkout (copy it into your worktree). Youth: demo.sam, demo.liam, demo.aiden (consent lapsed), demo.grace. Leader: demo.leader@ignite-demo.invalid; `npm run demo:code` prints its current authenticator code.
- Run the dev server on your own port (`npx next dev -p 30xx`) and check your screens in a browser as a demo user. Content you create while testing is fine; it's removed before launch.
- **One command for everything:** `npm run verify` runs types, lint, unit tests, database tests, build, then the end-to-end flows, in that order. It stops at the first failure and prints how long each step took. Options: `-- --screens` (also take screenshots), `-- --no-db`, `-- --no-e2e`.
- **Screenshots:** `npm run screens` (after `npm run build`) takes phone-sized pictures of every main screen as the demo users and saves them to `test-results/screens/`. It exits 1 on any console error or failed request. `-- --only=leader` limits it to some screens; `-- --base=https://…` points it at the live site.
- **Ports:** the end-to-end tests own **3100** and always start a fresh server there; screenshots use **3200**; helper agents use their own `30xx` for `next dev`. Never leave a server running on 3100, or the end-to-end tests will refuse to start.

## Briefing helper agents (lessons from December 2026)
- Say which files each agent owns and which shared files (`database.types.ts`, `access_rules.test.sql`) others are editing too: re-read just before editing, and touch only your section.
- `npm run test:db` runs against the **live** project, which has real groups and demo youth. Database tests must check only their own fixture rows, never "all groups" or "all rows".
- Give each agent a distinct migration timestamp. The lead applies migrations, runs `npm run verify` and commits; agents don't.
- An agent doing visual work should check its own screens (`next dev` on its own port, or `npm run screens -- --base=http://localhost:30xx`) before reporting. Problems like a badly sized drawing only show on screen.
- Ask for action-log codes with suggested wording, so the lead can add them to `_lib/action-log.ts` in one place.
- Small jobs (one or two files) are quicker done directly than briefed to an agent. Use agents for independent chunks that can run in parallel.
