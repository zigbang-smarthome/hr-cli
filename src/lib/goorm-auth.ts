/**
 * Goorm auth via Playwright headed Google OAuth.
 *
 * - Launches a real Chromium window
 * - User signs in with Google
 * - Once redirected to /manage/my, capture .goorm.io cookies
 * - Save to ~/.config/goorm/credentials.json
 *
 * Playwright is loaded dynamically so the rest of the CLI does not require it
 * at compile time. If missing, prints install instructions.
 */

import type { GoormCookie, GoormCredentials } from "../types/goorm.ts";
import { AuthError } from "./errors.ts";

export interface LoginOptions {
  channel: string; // e.g. "zigbang"
  /** Override start URL (defaults to https://<channel>.goorm.io/manage/my) */
  startUrl?: string;
  /** Max time to wait for login completion in seconds (default 600). */
  timeoutSec?: number;
}

async function loadPlaywright(): Promise<typeof import("playwright")> {
  try {
    return await import("playwright");
  } catch {
    throw new AuthError(
      [
        "Playwright is not installed. Goorm auth login requires it.",
        "  bun add playwright       # or npm i playwright",
        "  bunx playwright install chromium",
      ].join("\n"),
    );
  }
}

export async function login(opts: LoginOptions): Promise<GoormCredentials> {
  const playwright = await loadPlaywright();
  const startUrl = opts.startUrl ?? `https://${opts.channel}.goorm.io/manage/my`;
  const timeoutMs = (opts.timeoutSec ?? 600) * 1000;

  const browser = await playwright.chromium.launch({
    headless: false,
    args: ["--start-maximized"],
  });
  const ctx = await browser.newContext({ viewport: null });
  const page = await ctx.newPage();
  await page.goto(startUrl);

  console.error("");
  console.error("─".repeat(60));
  console.error("Chromium 창에서 Google 로그인을 완료하세요.");
  console.error(`목표 URL: ${startUrl}`);
  console.error(`(${Math.floor((opts.timeoutSec ?? 600) / 60)}분 안에 로그인 완료)`);
  console.error("─".repeat(60));
  console.error("");

  // Wait until we land back on the channel host with the manage path.
  const targetHost = `${opts.channel}.goorm.io`;
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const url = page.url();
    if (url.startsWith(`https://${targetHost}/manage`)) {
      // Authenticated landing — verify cookies are present
      const cookies = await ctx.cookies();
      const goormSid = cookies.find((c) => c.name === "goormaccounts.sid");
      if (goormSid) break;
    }
    await page.waitForTimeout(500);
  }

  if (Date.now() >= deadline) {
    await browser.close();
    throw new AuthError("Login timed out — Chromium window did not reach the manage page in time.");
  }

  const rawCookies = await ctx.cookies();
  const cookies: GoormCookie[] = rawCookies
    .filter((c) => c.domain.endsWith("goorm.io"))
    .map((c) => ({
      name: c.name,
      value: c.value,
      domain: c.domain,
      path: c.path || "/",
      expires: c.expires,
      httpOnly: c.httpOnly ?? false,
      secure: c.secure ?? false,
      sameSite: c.sameSite as GoormCookie["sameSite"],
    }));

  // Optional: extract email from goormaccounts.sid JWT for display
  let email: string | undefined;
  const accountsCookie = cookies.find((c) => c.name === "goormaccounts.sid");
  if (accountsCookie) {
    const parts = accountsCookie.value.split(".");
    if (parts.length === 3 && parts[1]) {
      try {
        const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString()) as {
          email?: string;
        };
        email = payload.email;
      } catch {}
    }
  }

  await browser.close();

  return {
    channel: opts.channel,
    email,
    cookies,
    capturedAt: Math.floor(Date.now() / 1000),
  };
}
