import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
// Plain JS helper shared with the demo-data script (allowJs is on).
import { totp } from "../scripts/totp.mjs";

type Secrets = {
  youth: { first: string; username: string; password: string; group: string; consentLapsed: boolean }[];
  leader: { email: string; password: string; totpSecret: string };
  groupLeader?: { email: string; password: string; totpSecret: string; group: string };
};

export function secrets(): Secrets {
  return JSON.parse(readFileSync(join(process.cwd(), ".demo-secrets.json"), "utf8"));
}

export function youth(first: string) {
  const y = secrets().youth.find((x) => x.first === first);
  if (!y) throw new Error(`No demo youth ${first}`);
  return y;
}

export async function signInYouth(page: Page, first: string) {
  const y = youth(first);
  await page.goto("/sign-in");
  await page.getByLabel("Username").fill(y.username);
  await page.getByLabel("Passcode").fill(y.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/today/);
}

let lastLeaderCode = "";

/** Signs in the demo leader, including the authenticator step. Waits for a fresh code if needed. */
export async function signInLeader(page: Page) {
  const { leader } = secrets();
  await page.goto("/leader/sign-in");
  await page.getByLabel("Email").fill(leader.email);
  await page.getByLabel("Passcode").fill(leader.password);
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByLabel("Code from your authenticator app")).toBeVisible();
  let code = totp(leader.totpSecret);
  // A code can't be used twice: wait for the next 30-second window.
  while (code === lastLeaderCode) {
    await page.waitForTimeout(2_000);
    code = totp(leader.totpSecret);
  }
  lastLeaderCode = code;
  await page.getByLabel("Code from your authenticator app").fill(code);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/leader$/);
}

let lastGroupLeaderCode = "";

/** Signs in the demo group leader (authenticator step included). They land in the youth app. */
export async function signInGroupLeader(page: Page) {
  const gl = secrets().groupLeader;
  if (!gl) throw new Error("No demo group leader: run node --env-file=.env.local scripts/demo-data.mjs group-leader");
  await page.goto("/leader/sign-in");
  await page.getByLabel("Email").fill(gl.email);
  await page.getByLabel("Passcode").fill(gl.password);
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByLabel("Code from your authenticator app")).toBeVisible();
  let code = totp(gl.totpSecret);
  while (code === lastGroupLeaderCode) {
    await page.waitForTimeout(2_000);
    code = totp(gl.totpSecret);
  }
  lastGroupLeaderCode = code;
  await page.getByLabel("Code from your authenticator app").fill(code);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/today/);
}
