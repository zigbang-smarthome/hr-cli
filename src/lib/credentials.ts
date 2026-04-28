import { join } from "node:path";
import { mkdir, readFile, writeFile, unlink, chmod } from "node:fs/promises";
import { homedir } from "node:os";
import type { GreetingCredentials } from "../types/index.ts";
import { AuthError } from "./errors.ts";

const CONFIG_DIR = join(homedir(), ".config", "greeting");
const CREDENTIALS_FILE = join(CONFIG_DIR, "credentials.json");

async function ensureConfigDir(): Promise<void> {
  await mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
}

export async function storeCredentials(creds: GreetingCredentials): Promise<void> {
  await ensureConfigDir();
  await writeFile(CREDENTIALS_FILE, JSON.stringify(creds, null, 2) + "\n", { mode: 0o600 });
  await chmod(CREDENTIALS_FILE, 0o600);
}

export async function loadCredentials(): Promise<GreetingCredentials | null> {
  try {
    const content = await readFile(CREDENTIALS_FILE, "utf-8");
    return JSON.parse(content) as GreetingCredentials;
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

export async function requireCredentials(): Promise<GreetingCredentials> {
  const creds = await loadCredentials();
  if (!creds) {
    throw new AuthError('Not authenticated. Run "ghr auth login" first.');
  }
  const now = Math.floor(Date.now() / 1000);
  if (creds.exp <= now) {
    throw new AuthError('Token expired. Run "ghr auth login" again.');
  }
  const daysRemaining = (creds.exp - now) / 86400;
  if (daysRemaining < 3) {
    console.error(`\x1b[33m⚠\x1b[0m Token expires in ${Math.floor(daysRemaining)} days. Re-login soon.`);
  }
  return creds;
}

export function credentialsPath(): string {
  return CREDENTIALS_FILE;
}
