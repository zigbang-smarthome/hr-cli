import { join } from "node:path";
import { mkdir, readFile, writeFile, unlink, chmod } from "node:fs/promises";
import { homedir } from "node:os";
import type { GoormCredentials, GoormJwtPayload } from "../types/goorm.ts";
import { AuthError } from "./errors.ts";

const CONFIG_DIR = join(homedir(), ".config", "goorm");
const CREDENTIALS_FILE = join(CONFIG_DIR, "credentials.json");

async function ensureConfigDir(): Promise<void> {
  await mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
}

export async function storeCredentials(creds: GoormCredentials): Promise<void> {
  await ensureConfigDir();
  await writeFile(CREDENTIALS_FILE, JSON.stringify(creds, null, 2) + "\n", { mode: 0o600 });
  await chmod(CREDENTIALS_FILE, 0o600);
}

export async function loadCredentials(): Promise<GoormCredentials | null> {
  try {
    const content = await readFile(CREDENTIALS_FILE, "utf-8");
    return JSON.parse(content) as GoormCredentials;
  } catch {
    return null;
  }
}

export async function removeCredentials(): Promise<boolean> {
  try {
    await unlink(CREDENTIALS_FILE);
    return true;
  } catch {
    return false;
  }
}

/** Decode the goormaccounts.sid JWT (no verification) — returns null if not present/invalid. */
export function decodeAccountsJwt(creds: GoormCredentials): GoormJwtPayload | null {
  const cookie = creds.cookies.find((c) => c.name === "goormaccounts.sid");
  if (!cookie) return null;
  const parts = cookie.value.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url").toString()) as GoormJwtPayload;
  } catch {
    return null;
  }
}

export async function requireCredentials(): Promise<GoormCredentials> {
  const creds = await loadCredentials();
  if (!creds) {
    throw new AuthError('Not authenticated. Run "hr goorm auth login" first.');
  }
  const jwt = decodeAccountsJwt(creds);
  if (jwt) {
    const now = Math.floor(Date.now() / 1000);
    if (jwt.exp <= now) {
      throw new AuthError('goormaccounts.sid expired. Run "hr goorm auth login" again.');
    }
    const daysRemaining = (jwt.exp - now) / 86400;
    if (daysRemaining < 3) {
      console.error(`\x1b[33m⚠\x1b[0m goormaccounts.sid expires in ${Math.floor(daysRemaining)} days. Re-login soon.`);
    }
  }
  return creds;
}

export function credentialsPath(): string {
  return CREDENTIALS_FILE;
}

/** Build a Cookie header string from stored credentials. */
export function buildCookieHeader(creds: GoormCredentials): string {
  return creds.cookies.map((c) => `${c.name}=${c.value}`).join("; ");
}
