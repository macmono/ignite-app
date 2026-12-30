// Every check, in the right order, stopping at the first failure:
//   types → lint → unit tests → database access rules → build → end-to-end flows (→ screenshots)
//
//   npm run verify                  everything except screenshots
//   npm run verify -- --screens     also take phone screenshots (npm run screens)
//   npm run verify -- --no-db       skip the database tests (e.g. offline)
//   npm run verify -- --no-e2e      skip the end-to-end flows
//   npm run verify -- --quick       while building: types, lint (changed files) and unit tests only
//
// The database and end-to-end steps use the linked Supabase project and the demo accounts
// (npm run demo:seed first; npm run demo:clean before real youth join). Before the end-to-end
// flows it clears the 5-try Join lock, which the flows would otherwise trip.
import { spawnSync } from "node:child_process";

const has = (flag) => process.argv.includes(flag);
const quick = has("--quick");
// Quick mode lints only files changed since the last commit (plus new ones).
const changed = spawnSync("git", ["status", "--porcelain"], { encoding: "utf8" }).stdout
  .split("\n").filter((l) => l.length > 3 && !l.slice(0, 2).includes("D")).map((l) => l.slice(3).trim().replace(/^"|"$/g, ""))
  .filter((f) => /\.(ts|tsx|js|mjs)$/.test(f));
const steps = [
  ["Types", "npx tsc --noEmit"],
  quick
    ? changed.length && ["Lint (changed files)", `npx eslint --cache ${changed.map((f) => JSON.stringify(f)).join(" ")}`]
    : ["Lint", "npx eslint --cache ."],
  ["Unit tests", "npx vitest run"],
  ...(quick ? [] : [
  !has("--no-db") && ["Database access rules", "npm run test:db"],
  ["Build", "npx next build"],
  !has("--no-e2e") && ["Clear the Join lock", 'npx supabase db query --remote --yes "delete from public.join_attempts"'],
  !has("--no-e2e") && ["End-to-end flows", "npx playwright test"],
  has("--screens") && ["Screenshots", "node scripts/screens.mjs"],
  ]),
].filter(Boolean);

const done = [];
for (const [name, cmd] of steps) {
  console.log(`\n▶ ${name}: ${cmd}`);
  const start = Date.now();
  const r = spawnSync(cmd, { shell: true, stdio: "inherit" });
  const secs = Math.round((Date.now() - start) / 1000);
  if (r.status !== 0) {
    console.log(`\n✗ ${name} failed after ${secs}s. Passed before it: ${done.map((d) => d[0]).join(", ") || "nothing"}.`);
    process.exit(r.status ?? 1);
  }
  done.push([name, secs]);
}
console.log("\n✓ All checks passed:");
for (const [name, secs] of done) console.log(`  ${name.padEnd(24)} ${secs}s`);
