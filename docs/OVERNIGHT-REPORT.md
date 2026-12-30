# Overnight report: 31 December 2026

Branch `user-testing-fixes`. Everything is committed, nothing is pushed, `main` is untouched. No database changes and no new migrations.

## What was built

| Commit | Item |
|---|---|
| `9f54cc8` | 1. Prayer wall as sticky notes: four warm tints picked from the request id (AA contrast), slight tilt (none with reduced motion), a strip of tape, name in Patrick Hand, body in the normal font. One column on phones, two from 760 px. Every function kept; cards are still `<article>`. |
| `d99b878` | 2. New `InfoTip` (`src/components/info-tip.tsx`): an "About this" (i) button with a native pop-up (Escape or tapping outside closes it, 44 px target). Long text moved into it on leader Home, People, Groups, Reports, Prayer (each tab), Plan (replaces the `<details>`), Campfire (both), youth Prayer and Share. |
| `4b4d680` | 3. Leader Home: Campfire is a quiet full-width row ("Campfire", hint, chevron) instead of a big button. |
| `01f4fe6` | 4. Plan: the first verse is one line: check, "Loaded:", the first 8 words, NIV. Errors unchanged. |
| `a8b4450` | 5. Share: a small dot (no number) on days where others in your group shared a reflection; earlier days with no reading say "Catch-up day". |
| `e0a827c` | 6. Screenshot fix: on phones "Loaded:" was squashed into the verse ("LoadedThe LORD…"). |
| `ed65364` | 7. Docs: HANDOFF, USER-TESTING, README screens and counts, new `docs/PILOT-READINESS.md`. |
| `a964bfa` | Tidy-up (you asked mid-evening): removed `shortDate`, the `StepKey` type and `.page.wide`, which nothing used. |

This report is the last commit.

## What was checked

`npm run verify -- --screens` passed in full at the end:

- Types and lint: clean.
- Unit tests: 185 passed (18 files).
- Database access rules: 77 passed (live project, rolled back).
- Build: passed.
- End-to-end flows: 12 passed.
- Screenshots: 22 screens, no console errors or failed requests. I looked at them at phone size and fixed the Plan line (above). I also checked the wall, InfoTip and Share dots in a browser at 375 px (no sideways scroll) and at 1024 px (two columns).

`npm run check` ran between items, and `npm run build` ran before each commit. Every subagent diff was reviewed before committing.

## Decisions I made for you

- **Who-can-see text stays visible.** On leader Prayer each tab keeps a one-line audience sentence ("Nobody else sees these until a leader decides", "All leaders see these…"); only the extra detail moved into (i). On youth Prayer the "Seen by…" line under the chips is unchanged, and (i) explains all three choices. On Share, "Replies are seen by your group and its leaders" stays; the "move off on Monday" line moved into (i). Groups keeps "Young people see their own group's posts and its leaders' names."
- **Plan** shows "Blank day = catch-up day. NIV, through API.Bible." under the heading, so the NIV notice isn't hidden in the pop-up.
- **Share dot** means "someone else in your group shared a reflection that day". There's no "seen" tracking, so it isn't "new since you last looked". Adding that would need storage; I left it out.
- **Campfire on Home**: a row, not a sixth tile. The five tiles are counts of work waiting, and Campfire isn't one.
- **Prayer wall on wide screens**: the youth page grows to 760 px only on Prayer, to fit two columns. Other youth pages stay 480 px.
- **InfoTip without JavaScript** (the first moment after a page loads) opens centred on screen; once loaded, it sits under its button.
- **`npm audit` warnings** (a hook showed them after each build): high-severity issues in `@fastify/busboy` and many `@vercel/*` packages, all inside the `vercel` CLI dev dependency. The only fix offered is a major `vercel` version change. That's the deploy tool, not code the app ships, so I changed nothing. Worth a look: `npm audit`, then decide on `npm i -D vercel@latest`.

## Not finished, and why

- Nothing from the list is left. Two things I couldn't see on screen: the "Catch-up day" wording (every day this week has a reading in the live plan) and Escape on the pop-up (browsers ignore simulated key presses; it's built into the native popover).

## Unapplied migrations

None.

## To push

In a Terminal tab, from `C:\Users\jay.yu\dev\ignite-app`:

```powershell
git -c credential.helper= push
```

Username `macmono`, then paste your token. The branch has 2 earlier unpushed commits plus tonight's 9.
