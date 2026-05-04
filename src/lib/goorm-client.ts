/**
 * Thin fetch wrapper for goorm.io APIs.
 *
 * Auth: Cookie header (built from stored credentials).
 * Channel-scoped: requests go to <channel>.goorm.io (e.g. zigbang.goorm.io).
 */

import type { GoormCredentials } from "../types/goorm.ts";
import { buildCookieHeader } from "./goorm-credentials.ts";
import { ApiError, AuthError } from "./errors.ts";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36";

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  /** Override channel (defaults to creds.channel) */
  channel?: string;
  /** Extra headers merged on top of defaults */
  headers?: Record<string, string>;
}

function buildUrl(channel: string, path: string, query?: RequestOptions["query"]): string {
  const url = new URL(path, `https://${channel}.goorm.io`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined) continue;
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

export async function api<T = unknown>(
  creds: GoormCredentials,
  path: string,
  opts: RequestOptions = {},
): Promise<T> {
  const channel = opts.channel ?? creds.channel;
  const headers: Record<string, string> = {
    Cookie: buildCookieHeader(creds),
    "User-Agent": UA,
    Accept: "application/json, text/plain, */*",
    Referer: `https://${channel}.goorm.io/manage/my`,
    Origin: `https://${channel}.goorm.io`,
  };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.headers) Object.assign(headers, opts.headers);

  const res = await fetch(buildUrl(channel, path, opts.query), {
    method: opts.method ?? "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    redirect: "manual", // a 302 typically means session expired (login redirect)
  });

  if (res.status === 302 || res.status === 401) {
    throw new AuthError('Session rejected. Run "hr goorm auth login" again.');
  }

  const ct = res.headers.get("content-type") ?? "";
  let body: unknown = undefined;
  let raw = "";
  if (ct.includes("json")) {
    raw = await res.text();
    try {
      body = raw ? JSON.parse(raw) : null;
    } catch {
      throw new ApiError(res.status, path, `invalid JSON: ${raw.slice(0, 100)}`);
    }
  } else {
    raw = await res.text();
    if (!res.ok) {
      throw new ApiError(res.status, path, raw.slice(0, 200));
    }
    // Non-JSON success — likely SPA fallback (404 in disguise)
    throw new ApiError(res.status, path, "non-JSON response (SPA fallback?)");
  }

  if (!res.ok) {
    const msg =
      (body as { err?: { msg?: string }; msg?: string })?.err?.msg ??
      (body as { msg?: string })?.msg ??
      raw.slice(0, 200);
    throw new ApiError(res.status, path, msg);
  }
  return body as T;
}
