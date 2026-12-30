// Phone-sized screenshots of every main screen, using the demo accounts. Read-only: it signs in
// and looks, but never posts, reads to the end or decides anything.
//
//   npm run build && npm run screens                      local build, on port 3200
//   npm run screens -- --only=leader                      only screens whose name contains "leader"
//   npm run screens -- --base=https://ignite-seven-psi.vercel.app   the live site (no local server)
//
// Port 3200 on purpose: the end-to-end tests own 3100. The script waits until the server answers
// (no fixed sleep), stops the server it started when done, and exits 1 if a page logged a console
// error or a request failed. Pictures go to test-results/screens/ (git-ignored).
// Needs `npm run demo:seed` first (logins come from .demo-secrets.json).
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium, devices } from "@playwright/test";
import { totp } from "./totp.mjs";

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=");
const PORT = 3200;
const BASE = arg("base") ?? `http://localhost:${PORT}`;
const ONLY = arg("only");
const OUT = "test-results/screens";
mkdirSync(OUT, { recursive: true });

const SIGNED_OUT = [["signed-out-sign-in", "/sign-in"], ["signed-out-join", "/join"]];
const YOUTH = [
  ["youth-today", "/today"], ["youth-read", "/today/read"], ["youth-group", "/group"], ["youth-prayer", "/prayer"],
  ["youth-me", "/me"], ["youth-avatar", "/me/avatar"], ["youth-welcome", "/welcome"], ["youth-campfire", "/campfire"],
];
const GROUP_LEADER = [["groupleader-today", "/today"], ["groupleader-prayer", "/prayer"], ["groupleader-group", "/group"]];
const LAPSED = [["youth-lapsed-group", "/group"]];
const LEADER = [
  ["leader-home", "/leader"], ["leader-log", "/leader/log"], ["leader-plan", "/leader/plan"],
  ["leader-reports", "/leader/reports"], ["leader-people", "/leader/people"], ["leader-groups", "/leader/groups"],
  ["leader-prayer", "/leader/prayer"], ["leader-campfire", "/leader/campfire"],
];
const wanted = (list) => list.filter(([name]) => !ONLY || name.includes(ONLY));

let server;
async function startServer() {
  if (arg("base")) return;
  server = spawn(`npx next start -p ${PORT}`, { shell: true, stdio: "ignore" });
  const until = Date.now() + 120_000;
  while (Date.now() < until) {
    try {
      const res = await fetch(`${BASE}/sign-in`);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`The server on port ${PORT} didn't start within 2 minutes. Did you run npm run build?`);
}
function stopServer() {
  if (!server?.pid) return;
  // On Windows `npx` starts a child process tree; stop the whole tree.
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
  else server.kill();
}

const problems = [];
async function run() {
  await startServer();
  const s = JSON.parse(readFileSync(".demo-secrets.json", "utf8"));
  const browser = await chromium.launch();
  const phone = { ...devices["iPhone 13"] };
  delete phone.defaultBrowserType;

  async function page(tag) {
    const p = await (await browser.newContext({ ...phone, baseURL: BASE })).newPage();
    p.on("console", (m) => { if (m.type() === "error") problems.push(`[${tag}] console: ${m.text().slice(0, 200)}`); });
    p.on("requestfailed", (r) => {
      const why = r.failure()?.errorText ?? "";
      if (!/ERR_ABORTED/.test(why)) problems.push(`[${tag}] request failed: ${r.url().slice(0, 120)} ${why}`); // aborted = normal redirect
    });
    return p;
  }
  async function shoot(p, list) {
    for (const [name, path] of list) {
      await p.goto(path, { waitUntil: "networkidle" });
      await p.waitForTimeout(500);
      await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
      console.log(`  ${name.padEnd(22)} ${path}`);
    }
  }
  async function youth(i, tag) {
    const p = await page(tag);
    await p.goto("/sign-in");
    await p.getByLabel("Username").fill(s.youth[i].username);
    await p.getByLabel("Passcode").fill(s.youth[i].password);
    await p.getByRole("button", { name: "Sign in" }).click();
    await p.waitForURL(/\/today/);
    return p;
  }

  if (wanted(SIGNED_OUT).length) await shoot(await page("signed-out"), wanted(SIGNED_OUT));
  if (wanted(YOUTH).length) await shoot(await youth(0, "youth"), wanted(YOUTH));
  const lapsed = s.youth.findIndex((y) => y.consentLapsed);
  if (wanted(LAPSED).length && lapsed >= 0) await shoot(await youth(lapsed, "lapsed"), wanted(LAPSED));
  // Leaders and group leaders sign in the same way (with an authenticator code).
  async function withCode(tag, who, lands) {
    const p = await page(tag);
    await p.goto("/leader/sign-in");
    await p.getByLabel("Email").fill(who.email);
    await p.getByLabel("Passcode").fill(who.password);
    await p.getByRole("button", { name: "Next" }).click();
    await p.getByLabel("Code from your authenticator app").fill(totp(who.totpSecret));
    await p.getByRole("button", { name: "Sign in" }).click();
    await p.waitForURL(lands);
    return p;
  }
  if (wanted(LEADER).length) await shoot(await withCode("leader", s.leader, /\/leader$/), wanted(LEADER));
  if (wanted(GROUP_LEADER).length && s.groupLeader) {
    await shoot(await withCode("group-leader", s.groupLeader, /\/today/), wanted(GROUP_LEADER));
  }
  await browser.close();
}

try {
  console.log(`Screens from ${BASE} → ${OUT}/`);
  await run();
} catch (e) {
  problems.push(String(e?.message ?? e));
} finally {
  stopServer();
}
if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n${problems.join("\n")}`);
  process.exit(1);
}
console.log("\nNo console errors or failed requests.");
