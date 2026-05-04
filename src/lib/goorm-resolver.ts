/**
 * Lecture identifier resolution.
 *
 * Most goorm.io URLs use `sequence` (e.g. 54904) but the API requires `index`
 * (e.g. lec_FRhmn_1740557398622). This helper accepts either and returns the index.
 */

import type { GoormCredentials, GoormLectureSummary } from "../types/goorm.ts";
import { api } from "./goorm-client.ts";
import { ApiError } from "./errors.ts";

export async function resolveLectureIndex(
  creds: GoormCredentials,
  identifier: string,
): Promise<string> {
  // Already an index
  if (identifier.startsWith("lec_")) return identifier;

  // Try as sequence (numeric)
  const env = await api<{ list: GoormLectureSummary[] }>(creds, "/api/lecture/assessment");
  const numeric = Number(identifier);
  const found = env.list.find(
    (l) => l.sequence === numeric || l.index === identifier || l.url_slug === identifier,
  );
  if (!found) {
    throw new ApiError(404, "/api/lecture/assessment", `lecture not found: ${identifier}`);
  }
  return found.index;
}
