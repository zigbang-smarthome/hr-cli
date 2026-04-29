/**
 * Thin fetch wrapper for api.greetinghr.com.
 *
 * Auto-injects:
 *   - Authorization (raw token, no Bearer)
 *   - Origin / Referer to satisfy server checks
 *   - timezone / x-greeting-trace-id (per request)
 *   - X-Greeting-Workspace-Id and (when relevant) X-Greeting-Opening-Id
 */

import type { ApiEnvelope, GreetingCredentials } from "../types/index.ts";
import { ApiError, AuthError } from "./errors.ts";

const BASE = "https://api.greetinghr.com";

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  openingId?: number;
  applicantId?: number | string;
  /** Override workspace from credentials if needed */
  workspaceId?: number;
  /** Extra headers merged on top of defaults (e.g. X-Api-Version) */
  headers?: Record<string, string>;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(path, BASE);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined) continue;
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

export async function api<T = unknown>(
  creds: GreetingCredentials,
  path: string,
  opts: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: creds.accessToken,
    Accept: "application/json, text/plain, */*",
    Origin: "https://app.greetinghr.com",
    Referer: "https://app.greetinghr.com/",
    timezone: "-540",
    "x-greeting-trace-id": crypto.randomUUID(),
    "X-Greeting-Workspace-Id": String(opts.workspaceId ?? creds.workspaceId),
  };
  if (opts.openingId) headers["X-Greeting-Opening-Id"] = String(opts.openingId);
  if (opts.applicantId !== undefined) headers["X-Greeting-Applicant-Id"] = String(opts.applicantId);
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.headers) Object.assign(headers, opts.headers);

  const res = await fetch(buildUrl(path, opts.query), {
    method: opts.method ?? "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  if (res.status === 401) {
    throw new AuthError('Token rejected. Run "hr greeting auth login" again.');
  }

  let env: ApiEnvelope<T> | null = null;
  let raw = "";
  try {
    raw = await res.text();
    env = raw ? (JSON.parse(raw) as ApiEnvelope<T>) : null;
  } catch {
    // non-JSON response (e.g. PDF, file) — return raw
  }

  if (!res.ok) {
    const msg = env?.message ?? raw.slice(0, 200) ?? `HTTP ${res.status}`;
    throw new ApiError(res.status, path, msg);
  }
  if (env && env.success === false) {
    throw new ApiError(res.status, path, env.message ?? "request failed");
  }
  if (env) return env.data;
  return raw as unknown as T;
}
