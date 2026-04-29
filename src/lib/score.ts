/**
 * Score parser shared by eval-add / eval-update.
 *
 * Accepts numeric (0-100), Korean STEP5 aliases, or English aliases.
 * Returns null for empty/undefined.
 */

const SCORE_ALIASES: Record<string, number> = {
  "매우적합": 100, "매우 적합": 100, "perfect": 100, "highly-suitable": 100,
  "적합": 75, "strong": 75, "suitable": 75,
  "보통": 50, "ok": 50, "average": 50, "neutral": 50,
  "부적합": 25, "weak": 25, "unsuitable": 25,
  "매우부적합": 0, "매우 부적합": 0, "reject": 0, "highly-unsuitable": 0,
};

export function parseScore(raw: string | undefined): number | null {
  if (raw === undefined || raw === "") return null;
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  if (SCORE_ALIASES[lower] !== undefined) return SCORE_ALIASES[lower]!;
  if (SCORE_ALIASES[trimmed] !== undefined) return SCORE_ALIASES[trimmed]!;
  const n = Number(trimmed);
  if (Number.isFinite(n)) return n;
  throw new Error(
    `Cannot parse score "${raw}". Use 0-100 or one of: 매우적합|적합|보통|부적합|매우부적합 (or perfect|strong|ok|weak|reject)`,
  );
}
