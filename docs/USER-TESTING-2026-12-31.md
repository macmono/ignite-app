# User testing, 31 December 2026: what changed and what's open

## Fixed on branch `user-testing-fixes`

| Feedback | Change |
|---|---|
| Highlighting a verse isn't discoverable | Scripture step has a hint box ("Tap a verse to highlight it…"), a tick on picked verses, and a count |
| Show the whole chapter, with the extract picked out | O/A/P steps open on the whole passage with the picked verses highlighted; "Show just my verse" goes back |
| "You did it" fire looked like a streak counter | Now a tick |
| Why is the challenge card dotted? | Solid card |
| Didn't realise the Friday talk line opens | "Tap to see Friday's talk in one line", underlined, with a chevron |
| Leader posts should look different | Leader posts get a green edge; leader replies (group and prayer) are green-tinted |
| Long text doesn't wrap | Long words wrap everywhere (they overflowed on prayer cards and in My history) |
| Leader sign-in: no back, no show passcode | Back link (and "use a different email" on the code step); Show/Hide passcode on leader and youth sign-in |
| Answered can't be undone | "Undo Answered" and "Archive" on your own answered request on the wall |
| My History sub-filters look like the main tabs | Prayer status filters are an underlined text row, not chips |
| Retention rules hard to read | Me shows "How long things stay" as two lines: 30 days, 12 months |
| Plan: too much text | Help folded behind an (i) "How to write a passage"; intro cut to one line |
| People shows consent expired | DemoAiden is seeded as lapsed on purpose. Two real gaps fixed: no consent on file showed "Active" (now lapsed, "None on file"), and the anniversary day showed "due" while the database already blocked posting |

## Built next (also on `user-testing-fixes`)

- **Share:** the Group tab is now called "Share". The route is still `/group`.
- **Group leaders** (decided 31 Dec): a new `group_leader` role. Current leaders stay full leaders (the admins).
  - Group leaders use the youth app in their own group and see every "Leaders only" request, which they can reply to. They can also reply in their own group.
  - They sign in with email, passcode and an authenticator app.
  - They aren't counted in the Campfire, have no console, and see no reports.
  - Migrations: `20270101000000`, `20270101000100`. There are 18 new access-rule tests (77 in total).
- **Intro:** three steps on `/welcome` (What is Ignite?, What's SOAP?, Get ready checklist).
- **Animal avatars:** 10 drawings, picked at `/me/avatar`. Shown on Me, Share and Prayer. The database checks the name against the list. There are no uploads.
- **Leader Prayer:** tabs for To check, Leaders only, Groups and All Ignite.
- **Plan:** this week plus the next three, and a "Past" tag on earlier days (which can still be changed).
- **Before deploying:** the database migrations must go live *before* this code, because the new screens read the `avatar` column.

## Second round of feedback (31 Dec, late)

- **Share by day:**
  - One day at a time: day buttons from Monday to today.
  - Each day shows its reading first, then the group's reflections, then the replies under each.
  - Share has no post box. Reflections come only from the end of SOAP, and the server checks the reading was finished.
  - Each post remembers its reading day (migration `20270101000200`, applied 31 Dec).
- **Scripture context:** the day's verses only, plus "Read all of John 15 for context" (Bible Gateway, NIV, new tab). It uses none of the API.Bible quota.
- **Text boxes:** a counter ("120 / 500") on every text box. Boxes grow and wrap, and reply boxes are no longer one-line inputs.

## Built 31 Dec (overnight)

One commit each, all on `user-testing-fixes`. The final list, including small screenshot fixes and the tidy-up, is in `docs/OVERNIGHT-REPORT.md`.

| Feedback | Commit | Change |
|---|---|---|
| Prayer wall as sticky notes | `9f54cc8` | Each request on `/prayer` is a note in one of four warm tints (picked from the request id, all readable against the ink), with a slight tilt (none if the phone asks for reduced motion) and a strip of tape. The author's animal avatar and name sit at the top, the name in a handwriting font (Patrick Hand) and the body in the normal font, so long text stays easy to read. One column on phones, two from 760 px. Every function is kept. |
| Too much instruction text | `d99b878` | New "About this" button with an (i) that opens a short pop-up (Escape or tapping outside closes it; 44 px target). Used on leader Home, People, Groups, Reports, leader Prayer, Plan, Campfire (leader and youth), youth Prayer and Share. Who can see a post, the paused-posting notices, "Need help?" and the NIV notice stay on the page. |
| Leader Home: Campfire button too big | `4b4d680` | Campfire is a quiet full-width row: flame, "Campfire", a hint and a chevron. |
| Plan: remove the first-verse preview | `01f4fe6` | Kept, but small: one line with a tick, "Loaded:", the first 8 words and NIV. Errors look the same as before. |
| Share: see who has shared, and earlier days with no reading | `a8b4450` | A small dot (no number) on a day button when others in your group shared a reflection that day. Earlier days with no reading say "Catch-up day". |

## Still open

Done:

- **Share feed scope:** done (see above).
- **Prayer wall as sticky notes:** done.
- **Plan first-verse preview:** done, now one compact line.
- **Instruction text:** done, moved into (i) pop-ups.
- **Character counter on text boxes:** done. Every text box has one. Limits: post 500, reply 300, prayer 400.

Still open:

1. **Leader "view as youth"** (February). Group leaders now cover most of this. Full leaders could get a read-only view.
2. **Editing posts** (February). Safety: what a young person saw must not be lost. If allowed: edits only before anyone replies or reports, "(edited)" shown, earlier text kept for leaders.
3. **History links back to the reading:** left out for now (owner's call, 31 Dec).

## Already true (the tester missed it)

- "Leaders only" wording exists ("Seen by all youth leaders, never just one…"), but only under the chips. (The "Who can see it?" pop-up on youth Prayer now covers this.)
- Answered requests could already be put back and archived from My history.
