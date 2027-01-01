import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { signInGroupLeader, signInLeader, signInYouth } from "./helpers";

// The whole launch loop, end to end, against the linked project with demo data.
// One leader and three youth, each in their own browser. Runs in order.
test.describe.configure({ mode: "serial" });

const stamp = Date.now().toString(36).slice(-5);
// Names allow letters only, so spell the run stamp in letters. "Demo…" so `npm run demo:clean` removes it.
const NEW_FIRST = `Demo${stamp.replace(/\d/g, (d) => "abcdefghij"[Number(d)])}`;
const NEW_NAME = `${NEW_FIRST} Z.`;
const USERNAME = `e2e.new${stamp}`;
const PASSCODE = `E2e-pass-${stamp}-ok`;
const POST_TEXT = `E2E reflection ${stamp}: God is faithful.`;
const PRAYER_TEXT = `E2E prayer ${stamp}: please pray for my exams.`;
const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const GROUP = "Mid high school boys (Years 9–10)";
// Next.js adds an empty role="alert" route announcer to every page; skip it.
const ALERT = '[role="alert"]:not(#__next-route-announcer__)';

// Next.js 16 keeps recently visited pages in the DOM, hidden, for instant Back.
// Only count what a person can actually see.
const seen = (page: Page, text: string) => page.getByText(text).filter({ visible: true });
// Cards are <article> elements; sections around them also contain the text, so never match those.
const seenCard = (page: Page, text: string) => page.locator("article", { hasText: text }).filter({ visible: true });

let leader: Page, newbie: Page, sam: Page, grace: Page;
const contexts: BrowserContext[] = [];

async function open(browser: Browser) {
  const ctx = await browser.newContext({ ...test.info().project.use, baseURL: BASE });
  contexts.push(ctx);
  return ctx.newPage();
}

test.beforeAll(async ({ browser }) => {
  leader = await open(browser);
  newbie = await open(browser);
  sam = await open(browser);
  grace = await open(browser);
});
test.afterAll(async () => { for (const c of contexts) await c.close(); });

test("signed-out people and youth can't reach the wrong pages", async () => {
  await newbie.goto("/today");
  await expect(newbie).toHaveURL(/\/sign-in/);
  await newbie.goto("/leader/people");
  await expect(newbie).toHaveURL(/\/leader\/(sign-in|two-step)/);

  await signInYouth(sam, "DemoSam");
  await sam.goto("/leader/reports");
  await expect(sam).not.toHaveURL(/\/leader\/reports/);
});

test("a leader adds a member after consent and gets a one-time code; the youth joins with it", async () => {
  await signInLeader(leader);
  await expect(leader.getByRole("heading", { level: 1 })).toBeVisible();

  await leader.goto("/leader/people");
  await leader.getByRole("button", { name: "Add a member" }).click();
  await leader.getByLabel("First name and last initial").fill(NEW_NAME);
  await leader.getByRole("radio", { name: GROUP }).check({ force: true });
  await leader.getByRole("radio", { name: "15 to 18" }).check({ force: true });
  await leader.getByLabel("The signed form is filed with the church office").check();
  await leader.getByRole("button", { name: "Create a one-time code" }).click();
  const code = (await leader.locator(".code").first().textContent())?.trim() ?? "";
  expect(code).toMatch(/^IG-[A-Z0-9]{6}$/);

  await newbie.goto("/join");
  await newbie.getByLabel("Your code").fill(code.toLowerCase().replace("-", " "));
  await newbie.getByRole("button", { name: "Check my code" }).click();
  await expect(seen(newbie, NEW_NAME)).toBeVisible();
  await expect(newbie.getByText(GROUP)).toBeVisible();
  await newbie.getByLabel("Choose a username").fill(USERNAME);
  await newbie.getByLabel("Choose a passcode").fill(PASSCODE);
  await newbie.getByRole("button", { name: "Join Ignite" }).click();
  await expect(newbie).toHaveURL(/\/welcome/);
  await expect(newbie.getByRole("heading", { name: `You’re in, ${NEW_FIRST}!` })).toBeVisible();
  // The three-step intro: what Ignite is, what SOAP is, what to have ready.
  await newbie.getByRole("button", { name: "Next" }).click();
  await expect(newbie.getByRole("heading", { name: "What’s SOAP?" })).toBeVisible();
  await newbie.getByRole("button", { name: "Next" }).click();
  await expect(newbie.getByRole("heading", { name: "Get ready" })).toBeVisible();
  await expect(newbie.getByRole("link", { name: "Go to today" })).toBeVisible();

  // The same code never works twice.
  const other = await newbie.context().browser()!.newPage();
  await other.goto(`${BASE}/join`);
  await other.getByLabel("Your code").fill(code);
  await other.getByRole("button", { name: "Check my code" }).click();
  await expect(other.locator(ALERT)).toContainText(/already been used|didn’t work|Too many tries/);
  await other.close();
});

test("the new member reads with SOAP, only the date is saved, and they share with their group", async () => {
  await newbie.goto("/today");
  await expect(newbie.getByRole("heading", { name: "My week" })).toBeVisible();
  const start = newbie.getByRole("link", { name: /Start reading|Read it again/ });
  test.skip((await start.count()) === 0, "No passage planned for today: set one at /leader/plan");
  await start.click();
  await expect(newbie).toHaveURL(/\/today\/read/);
  // The NIV from API.Bible, with the citation and copyright link its licence requires.
  await expect(seen(newbie, "(NIV)").first()).toBeVisible();
  await expect(newbie.getByRole("link", { name: "API.Bible" }).filter({ visible: true })).toHaveAttribute("href", "https://api.bible");
  await expect(newbie.getByRole("link", { name: "Copyright" }).filter({ visible: true })).toHaveAttribute("href", "/copyright");
  await newbie.locator("button.verse").first().click();
  for (const next of ["Observation", "Application", "Prayer"]) {
    await newbie.getByRole("button", { name: `Next: ${next}` }).click();
  }
  await newbie.getByRole("button", { name: "Finish" }).click();
  await expect(newbie.getByText("Only today's date is saved").or(newbie.getByText("Only today’s date is saved"))).toBeVisible();
  await newbie.getByLabel("Your post").fill(POST_TEXT);
  await newbie.getByRole("button", { name: "Share with my group" }).click();
  await expect(newbie).toHaveURL(/\/group/);
  await expect(seen(newbie, POST_TEXT)).toBeVisible();
  // Share shows the day's reading first, and has no post box of its own: reflections come from SOAP.
  await expect(seen(newbie, "Today’s reading")).toBeVisible();
  await expect(newbie.getByRole("button", { name: /Share something/ })).toHaveCount(0);

  await newbie.goto("/today");
  await expect(newbie.getByText(/Done for today/)).toBeVisible();
});

test("another member prays (names, never counts) and one report hides the post until a leader restores it", async () => {
  await sam.goto("/group");
  const post = seenCard(sam, POST_TEXT);
  await expect(post).toBeVisible();
  await post.getByRole("button", { name: /Praying/ }).click();
  await expect(post.getByText(/Praying: .*You/)).toBeVisible();

  await post.getByRole("link", { name: /Report/ }).first().click();
  await sam.getByRole("button", { name: /It’s unkind or bullying/ }).click();
  await expect(sam).toHaveURL(/\/group/);
  await expect(sam.getByText("Hidden. A leader will check it.")).toBeVisible();
  await expect(seen(sam, POST_TEXT)).toHaveCount(0);

  await newbie.goto("/group");
  await expect(seen(newbie, POST_TEXT)).toHaveCount(0);

  await leader.goto("/leader/reports");
  const card = seenCard(leader, POST_TEXT).first();
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: /restore it/ }).click();
  await expect(seenCard(leader, POST_TEXT).filter({ has: leader.getByRole("button", { name: /restore it/ }) })).toHaveCount(0);

  await sam.goto("/group");
  await expect(seen(sam, POST_TEXT)).toBeVisible();
});

test("“I’m worried” keeps the post up, reaches leaders as urgent, and needs steps and a note to close", async () => {
  await sam.goto("/group");
  const post = seenCard(sam, POST_TEXT);
  await post.getByRole("link", { name: /Report/ }).first().click();
  await sam.getByRole("button", { name: /I’m worried about this person/ }).click();
  await expect(sam.getByRole("heading", { name: "Thanks for looking out for them" })).toBeVisible();
  await expect(sam.getByText("1800 55 1800")).toBeVisible();
  await sam.goto("/group");
  await expect(seen(sam, POST_TEXT)).toBeVisible();

  await leader.goto("/leader");
  await expect(leader.locator(".attention a.urgent")).toBeVisible();
  await leader.goto("/leader/reports");
  const card = seenCard(leader, POST_TEXT).filter({ hasText: /Urgent concern/ }).first();
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Record and close" }).click();
  await expect(card.locator(ALERT)).toBeVisible();
  await card.getByRole("checkbox").first().check();
  await card.getByLabel("What you did (kept with the safeguarding record)").fill("E2E: talked with them after youth group with another leader nearby.");
  await card.getByRole("button", { name: "Record and close" }).click();
  await expect(seenCard(leader, POST_TEXT).filter({ has: leader.getByRole("button", { name: "Record and close" }) })).toHaveCount(0);
});

test("a request for all of Ignite waits for a leader, then everyone can pray for it", async () => {
  await newbie.goto("/prayer");
  await newbie.getByRole("button", { name: /Ask for prayer/ }).click();
  await newbie.getByLabel("Please pray for…").fill(PRAYER_TEXT);
  await newbie.getByRole("button", { name: /All Ignite/ }).first().click();
  await newbie.getByRole("button", { name: "Post request" }).click();
  await expect(seen(newbie, PRAYER_TEXT).first()).toBeVisible();

  await signInYouth(grace, "DemoGrace");
  await grace.goto("/prayer");
  await expect(seen(grace, PRAYER_TEXT)).toHaveCount(0);

  await leader.goto("/leader/prayer");
  const waiting = seenCard(leader, PRAYER_TEXT).first();
  await waiting.getByRole("button", { name: /Approve for all of Ignite/ }).click();
  await expect(
    seenCard(leader, PRAYER_TEXT).getByRole("button", { name: /Approve for all of Ignite/ }),
  ).toHaveCount(0);

  await grace.goto("/prayer");
  const card = seenCard(grace, PRAYER_TEXT);
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: /Praying/ }).click();
  await expect(card.getByText(/Praying: .*You/)).toBeVisible();
});

test("Me shows the journey and what we keep; “Need help?” lists 000 and Kids Helpline", async () => {
  await newbie.goto("/me");
  await expect(newbie.getByRole("heading", { name: "My journey" })).toBeVisible();
  await newbie.getByText("Your data", { exact: true }).click();
  await expect(newbie.getByRole("heading", { name: /What we keep/ })).toBeVisible();
  await newbie.getByRole("button", { name: "Need help?" }).click();
  await expect(newbie.getByText("1800 55 1800")).toBeVisible();
  await newbie.goto("/me/history");
  await expect(newbie.getByRole("heading", { name: "My history" })).toBeVisible();
});

test("a group leader uses the youth app, sees Leaders-only requests from other members, and can reply", async ({ browser }) => {
  const gl = await open(browser);
  await signInGroupLeader(gl);
  await expect(gl.getByRole("link", { name: "Share" })).toBeVisible();
  // No leader console for group leaders.
  await gl.goto("/leader");
  await expect(gl).toHaveURL(/\/today/);
  await gl.goto("/prayer");
  // The "Show" filters (the ask form has its own "Leaders only" chip).
  await gl.getByRole("group", { name: "Show" }).filter({ visible: true }).getByRole("button", { name: "Leaders only" }).click();
  const card = seenCard(gl, "Things at home are hard right now");
  await expect(card).toBeVisible();
  const reply = `Praying for you this week (${stamp})`;
  await card.getByRole("button", { name: "Reply as a leader" }).click();
  await card.getByLabel("Your reply").fill(reply);
  await card.getByRole("button", { name: "Send reply" }).click();
  await expect(seen(gl, reply)).toBeVisible();
  // Tidy up: delete the reply again (the database keeps its text in the action log).
  await seenCard(gl, reply).getByRole("button", { name: "Delete my reply" }).click();
  await expect(seen(gl, reply)).toHaveCount(0);
});

test("the layout fits a 375 px phone with no sideways scrolling", async () => {
  await newbie.setViewportSize({ width: 375, height: 812 });
  for (const path of ["/today", "/group", "/prayer", "/me"]) {
    await newbie.goto(path);
    const wide = await newbie.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(wide, `${path} scrolls sideways`).toBe(false);
  }
});

test("deleting the account removes the member, and they can't sign in again", async () => {
  await newbie.goto("/me/delete");
  await newbie.getByRole("button", { name: "Yes, delete it all" }).click();
  await expect(newbie).toHaveURL(/\/goodbye/);

  await newbie.goto("/sign-in");
  await newbie.getByLabel("Username").fill(USERNAME);
  await newbie.getByLabel("Passcode").fill(PASSCODE);
  await newbie.getByRole("button", { name: "Sign in" }).click();
  await expect(newbie.locator(ALERT)).toBeVisible();

  await leader.goto("/leader/people");
  await expect(seen(leader, NEW_NAME)).toHaveCount(0);
});

test("the Bible copyright page shows Biblica's NIV notice and credits API.Bible", async ({ request }) => {
  const r = await request.get(`${BASE}/copyright`);
  expect(r.ok()).toBe(true);
  const html = await r.text();
  expect(html).toContain("New International Version");
  expect(html).toContain("Biblica, Inc.");
  expect(html).toContain("https://api.bible");
});

test("the app can be installed: manifest and icons are served", async ({ request }) => {
  const m = await request.get(`${BASE}/manifest.webmanifest`);
  expect(m.ok()).toBe(true);
  const manifest = await m.json();
  expect(manifest.start_url).toBe("/today");
  for (const icon of manifest.icons) {
    const r = await request.get(`${BASE}${icon.src}`);
    expect(r.headers()["content-type"]).toContain("image/png");
  }
});
