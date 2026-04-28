/**
 * Local applicant → opening mapping cache.
 *
 * Greeting's API is opening-scoped — every applicant detail / documents /
 * memos call needs `--opening`. We populate this cache from `applicant list`
 * (which already iterates openings) and read it from the other commands so
 * the user rarely has to pass `--opening` explicitly.
 *
 * Cache miss → caller falls back to scanning openings (via resolver.ts).
 */

import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

interface Cache {
  // applicantId (string) -> openingId
  applicantToOpening: Record<string, number>;
  updatedAt: number;
}

const CACHE_FILE = join(homedir(), ".config", "greeting", "cache.json");

async function ensureDir(): Promise<void> {
  await mkdir(join(homedir(), ".config", "greeting"), { recursive: true, mode: 0o700 });
}

async function load(): Promise<Cache> {
  try {
    return JSON.parse(await readFile(CACHE_FILE, "utf-8")) as Cache;
  } catch {
    return { applicantToOpening: {}, updatedAt: 0 };
  }
}

async function save(c: Cache): Promise<void> {
  await ensureDir();
  await writeFile(CACHE_FILE, JSON.stringify({ ...c, updatedAt: Date.now() }, null, 2) + "\n", { mode: 0o600 });
}

export async function getOpeningId(applicantId: number | string): Promise<number | null> {
  const c = await load();
  return c.applicantToOpening[String(applicantId)] ?? null;
}

export async function rememberOpening(applicantId: number | string, openingId: number): Promise<void> {
  const c = await load();
  c.applicantToOpening[String(applicantId)] = openingId;
  await save(c);
}

export async function rememberMany(pairs: Array<{ applicantId: number | string; openingId: number }>): Promise<void> {
  if (pairs.length === 0) return;
  const c = await load();
  for (const { applicantId, openingId } of pairs) {
    c.applicantToOpening[String(applicantId)] = openingId;
  }
  await save(c);
}

export async function clearCache(): Promise<boolean> {
  try { await unlink(CACHE_FILE); return true; } catch { return false; }
}

export function cachePath(): string { return CACHE_FILE; }
