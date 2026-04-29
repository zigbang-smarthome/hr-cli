/**
 * Greeting HR auth flow.
 *
 * - User logs in once with email + password.
 * - Password is MD5-hashed client-side (matches the SPA) before posting to
 *   POST /authn/login/password.
 * - Server returns `accessToken` (JWT, 30-day exp) which is stored locally.
 * - Subsequent calls send `Authorization: <token>` (no "Bearer" prefix).
 *
 * Password is NEVER stored — only the token. Re-login is required after
 * 30 days, after server-side rotation, or on 2FA enrollment.
 */

import { createHash } from "node:crypto";
import { createInterface } from "node:readline/promises";
import type { GreetingCredentials, JwtPayload } from "../types/index.ts";
import { AuthError } from "./errors.ts";

const LOGIN_URL = "https://api.greetinghr.com/authn/login/password";

interface LoginResponse {
  is2FAUsing: boolean;
  passwordChangeRequire: boolean;
  isLocked: boolean;
  accessToken: string;
  expiresIn: number; // ms
}

function md5(s: string): string {
  return createHash("md5").update(s).digest("hex");
}

function decodeJwtPayload(token: string): JwtPayload {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) throw new AuthError("Malformed token");
  return JSON.parse(Buffer.from(parts[1], "base64url").toString()) as JwtPayload;
}

async function promptHidden(question: string): Promise<string> {
  process.stdout.write(question);
  const stdin = process.stdin;
  return new Promise((resolve, reject) => {
    let buf = "";
    const onData = (chunk: Buffer) => {
      const s = chunk.toString("utf8");
      for (const c of s) {
        if (c === "\n" || c === "\r") {
          process.stdout.write("\n");
          stdin.removeListener("data", onData);
          stdin.setRawMode(false);
          stdin.pause();
          return resolve(buf);
        }
        if (c === "") { // Ctrl-C
          stdin.setRawMode(false);
          stdin.pause();
          return reject(new AuthError("Aborted"));
        }
        if (c === "" || c === "\b") {
          if (buf.length > 0) buf = buf.slice(0, -1);
        } else {
          buf += c;
        }
      }
    };
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    stdin.on("data", onData);
  });
}

export interface LoginInput {
  email?: string;
  password?: string;
  workspaceId?: number;
}

export async function login(input: LoginInput = {}): Promise<GreetingCredentials> {
  let email = input.email ?? process.env.HR_GREETING_EMAIL;
  let password = input.password ?? process.env.HR_GREETING_PASSWORD;

  if (!email || !password) {
    if (!process.stdin.isTTY) {
      throw new AuthError(
        "Non-interactive: pass --email + --password or set HR_GREETING_EMAIL / HR_GREETING_PASSWORD",
      );
    }
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    if (!email) email = (await rl.question("Email: ")).trim();
    rl.close();
    if (!password) password = await promptHidden("Password: ");
  }

  const res = await fetch(LOGIN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/plain, */*",
      Origin: "https://app.greetinghr.com",
      Referer: "https://app.greetinghr.com/",
    },
    body: JSON.stringify({ email, platform: "MOBILE", password: md5(password) }),
  });

  if (!res.ok) {
    throw new AuthError(`Login failed: HTTP ${res.status}`);
  }

  const env = (await res.json()) as { success: boolean; data: LoginResponse | null; message: string | null };
  if (!env.success || !env.data) {
    throw new AuthError(`Login failed: ${env.message ?? "unknown"}`);
  }
  if (env.data.isLocked) throw new AuthError("Account is locked");
  if (env.data.is2FAUsing) {
    throw new AuthError(
      "2FA is enabled — programmatic login not yet supported. Disable 2FA on Greeting HR or open an issue.",
    );
  }
  if (env.data.passwordChangeRequire) {
    throw new AuthError("Password change required — please log in via the web UI first");
  }

  const token = env.data.accessToken;
  const payload = decodeJwtPayload(token);

  let workspaceId = input.workspaceId;
  if (!workspaceId) {
    workspaceId = await pickWorkspace(token);
  }

  return {
    email,
    workspaceId,
    accessToken: token,
    exp: payload.exp,
  };
}

async function pickWorkspace(token: string): Promise<number> {
  const res = await fetch("https://api.greetinghr.com/workspaces/joined", {
    headers: {
      Authorization: token,
      Accept: "application/json, text/plain, */*",
      Origin: "https://app.greetinghr.com",
      Referer: "https://app.greetinghr.com/",
    },
  });
  if (!res.ok) throw new AuthError(`Failed to fetch workspaces: HTTP ${res.status}`);
  const env = (await res.json()) as { success: boolean; data: { id: number; name?: string }[] | { datas?: { id: number; name?: string }[] } | null };
  const list = Array.isArray(env.data)
    ? env.data
    : (env.data as { datas?: { id: number; name?: string }[] } | null)?.datas ?? [];
  if (list.length === 0) throw new AuthError("No workspaces accessible to this user");
  if (list.length === 1) return list[0]!.id;

  // Multiple — let user choose interactively, or first if non-TTY
  if (!process.stdin.isTTY) return list[0]!.id;
  console.error("Multiple workspaces available:");
  list.forEach((w, i) => console.error(`  [${i + 1}] ${w.name ?? "(unnamed)"} (id=${w.id})`));
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ans = (await rl.question("Pick one (number): ")).trim();
  rl.close();
  const idx = Number.parseInt(ans, 10) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx >= list.length) throw new AuthError("Invalid selection");
  return list[idx]!.id;
}
