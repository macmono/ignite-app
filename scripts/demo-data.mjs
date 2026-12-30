// Demo accounts and content for testing against the real project.
//   node --env-file=.env.local scripts/demo-data.mjs seed
//   node --env-file=.env.local scripts/demo-data.mjs clean
// Every demo member's first name starts with "Demo", so `clean` can find them all.
// Logins and the demo leader's authenticator secret go to .demo-secrets.json (git-ignored).
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { totp } from "./totp.mjs";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUB = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SECRET = process.env.SUPABASE_SECRET_KEY;
const DOMAIN = process.env.YOUTH_EMAIL_DOMAIN;
if (!URL || !PUB || !SECRET || !DOMAIN) {
  console.error("Run with: node --env-file=.env.local scripts/demo-data.mjs seed|clean");
  process.exit(1);
}
const SECRETS_FILE = new globalThis.URL("../.demo-secrets.json", import.meta.url);

const admin = createClient(URL, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const pass = () => `Demo-${randomBytes(9).toString("base64url")}`;
const LEADER_EMAIL = "demo.leader@ignite-demo.invalid";
const GROUP_LEADER_EMAIL = "demo.groupleader@ignite-demo.invalid";
const GROUP_LEADER_GROUP = "Mid high school boys (Years 9–10)";

// Demo group leader (uses the youth app, sees Leaders-only prayer), with a verified authenticator.
async function addGroupLeader(groupId) {
  const password = pass();
  const user = must(await admin.auth.admin.createUser({ email: GROUP_LEADER_EMAIL, password, email_confirm: true }), "create group leader").user;
  const member = must(await admin.from("members").insert({
    auth_user_id: user.id, role: "group_leader", first_name: "DemoRuth", last_initial: "M", group_id: groupId,
    joined_at: new Date().toISOString(),
  }).select("id").single(), "group leader member");
  must(await admin.from("group_leaders").insert({ group_id: groupId, member_id: member.id }), "group leader link");
  const client = createClient(URL, PUB, { auth: { persistSession: false, autoRefreshToken: false } });
  must(await client.auth.signInWithPassword({ email: GROUP_LEADER_EMAIL, password }), "group leader sign-in");
  const factor = must(await client.auth.mfa.enroll({ factorType: "totp", friendlyName: "Demo" }), "enroll group leader");
  must(await client.auth.mfa.challengeAndVerify({ factorId: factor.id, code: totp(factor.totp.secret) }), "verify group leader");
  return { email: GROUP_LEADER_EMAIL, password, totpSecret: factor.totp.secret, group: GROUP_LEADER_GROUP };
}

const YOUTH = [
  { first: "DemoSam", initial: "K", username: "demo.sam", group: "Mid high school boys (Years 9–10)", age: "15-18", consentDaysAgo: 30 },
  { first: "DemoLiam", initial: "N", username: "demo.liam", group: "Mid high school boys (Years 9–10)", age: "15-18", consentDaysAgo: 60 },
  { first: "DemoAiden", initial: "Q", username: "demo.aiden", group: "Mid high school boys (Years 9–10)", age: "15-18", consentDaysAgo: 400 },
  { first: "DemoGrace", initial: "L", username: "demo.grace", group: "Junior girls (Years 7–8)", age: "12-14", consentDaysAgo: 30 },
];

const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const must = (res, what) => { if (res.error) throw new Error(`${what}: ${res.error.message}`); return res.data; };

async function seed() {
  if (existsSync(SECRETS_FILE)) {
    console.log("Demo data already seeded (.demo-secrets.json exists). Run `clean` first.");
    return;
  }
  const groups = must(await admin.from("groups").select("id, name").is("archived_at", null), "groups");
  const groupId = (name) => {
    const g = groups.find((x) => x.name === name);
    if (!g) throw new Error(`Missing group: ${name}`);
    return g.id;
  };

  const out = { youth: [], leader: null };
  const ids = {};
  for (const y of YOUTH) {
    const password = pass();
    const user = must(await admin.auth.admin.createUser({
      email: `${y.username}@${DOMAIN}`, password, email_confirm: true, app_metadata: { role: "youth" },
    }), `create ${y.username}`).user;
    const member = must(await admin.from("members").insert({
      auth_user_id: user.id, role: "youth", first_name: y.first, last_initial: y.initial,
      group_id: groupId(y.group), age_band: y.age, username: y.username, joined_at: new Date().toISOString(),
    }).select("id").single(), `member ${y.username}`);
    must(await admin.from("consents").insert({ member_id: member.id, received_on: daysAgo(y.consentDaysAgo) }), "consent");
    ids[y.first] = { member: member.id, group: groupId(y.group) };
    out.youth.push({ first: y.first, username: y.username, password, group: y.group, consentLapsed: y.consentDaysAgo > 365 });
  }

  // Demo leader with a verified authenticator, so tests can reach leader pages (aal2).
  const leaderPassword = pass();
  const leaderUser = must(await admin.auth.admin.createUser({
    email: LEADER_EMAIL, password: leaderPassword, email_confirm: true,
  }), "create leader").user;
  const leader = must(await admin.from("members").insert({
    auth_user_id: leaderUser.id, role: "leader", first_name: "DemoLeader", last_initial: "J",
  }).select("id").single(), "leader member");
  must(await admin.from("group_leaders").insert({ group_id: groupId("Mid high school boys (Years 9–10)"), member_id: leader.id }), "group leader");

  const asLeader = createClient(URL, PUB, { auth: { persistSession: false, autoRefreshToken: false } });
  must(await asLeader.auth.signInWithPassword({ email: LEADER_EMAIL, password: leaderPassword }), "leader sign-in");
  const factor = must(await asLeader.auth.mfa.enroll({ factorType: "totp", friendlyName: "Demo" }), "enroll");
  must(await asLeader.auth.mfa.challengeAndVerify({ factorId: factor.id, code: totp(factor.totp.secret) }), "verify");
  out.leader = { email: LEADER_EMAIL, password: leaderPassword, totpSecret: factor.totp.secret };
  out.groupLeader = await addGroupLeader(groupId(GROUP_LEADER_GROUP));

  // A little content so every screen has something on it.
  const mid = ids.DemoSam.group;
  must(await admin.from("posts").insert([
    { group_id: mid, author_id: ids.DemoLiam.member, body: "Verse 6 helped before my exam. I prayed instead of spiralling." },
    { group_id: mid, author_id: leader.id, body: "What is one thing you can hand to God this week?" },
  ]), "posts");
  must(await admin.from("prayer_requests").insert([
    { author_id: ids.DemoLiam.member, group_id: mid, audience: "group", body: "Please pray for my results this week." },
    { author_id: ids.DemoGrace.member, group_id: ids.DemoGrace.group, audience: "all", body: "Please pray for my grandpa’s surgery on Monday." },
    { author_id: ids.DemoSam.member, group_id: mid, audience: "leaders", body: "Things at home are hard right now. Please pray." },
  ]), "prayers");

  writeFileSync(SECRETS_FILE, JSON.stringify(out, null, 2));
  console.log(`Seeded ${out.youth.length} demo youth and 1 demo leader. Logins are in .demo-secrets.json`);
}

async function clean() {
  const demo = must(await admin.from("members").select("id, auth_user_id").like("first_name", "Demo%"), "find demo");
  const authIds = demo.map((m) => m.auth_user_id).filter(Boolean);
  if (demo.length) {
    must(await admin.from("reports").delete().or("target_author_name.like.Demo%,reporter_name.like.Demo%"), "reports");
    must(await admin.from("members").delete().in("id", demo.map((m) => m.id)), "members");
  }
  for (const id of authIds) must(await admin.auth.admin.deleteUser(id), "delete login");
  // Logins created by tests that never got as far as a member row.
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const u of list?.users ?? []) {
    if (u.email?.startsWith("demo.") || u.email?.startsWith("e2e.")) await admin.auth.admin.deleteUser(u.id);
  }
  must(await admin.from("audit_log").delete().or("actor_name.like.Demo%,detail.like.%Demo%"), "audit");
  must(await admin.from("join_attempts").delete().gte("id", 0), "attempts");
  if (existsSync(SECRETS_FILE)) rmSync(SECRETS_FILE);
  console.log(`Removed ${demo.length} demo members and ${authIds.length} demo logins.`);
}

const cmd = process.argv[2];
if (cmd === "seed") await seed();
else if (cmd === "clean") await clean();
else if (cmd === "code") {
  const s = JSON.parse(readFileSync(SECRETS_FILE, "utf8"));
  console.log(totp(s.leader.totpSecret));
} else if (cmd === "group-leader") {
  // Adds the demo group leader to data that was seeded before group leaders existed.
  const s = JSON.parse(readFileSync(SECRETS_FILE, "utf8"));
  if (s.groupLeader) console.log("The demo group leader already exists.");
  else {
    const g = must(await admin.from("groups").select("id").eq("name", GROUP_LEADER_GROUP).single(), "group");
    s.groupLeader = await addGroupLeader(g.id);
    writeFileSync(SECRETS_FILE, JSON.stringify(s, null, 2));
    console.log("Added the demo group leader. Login is in .demo-secrets.json");
  }
} else if (cmd === "group-leader-code") {
  console.log(totp(JSON.parse(readFileSync(SECRETS_FILE, "utf8")).groupLeader.totpSecret));
} else {
  console.error("Usage: seed | clean | code | group-leader | group-leader-code");
  process.exit(1);
}
