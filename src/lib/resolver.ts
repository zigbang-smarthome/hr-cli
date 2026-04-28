/**
 * Resolve an applicant's opening ID from cache or by scanning the workspace.
 *
 * Used by every opening-scoped applicant command so `--opening` can be omitted.
 * Cache miss = single API call per opening (v4.0 detail) until one returns 200.
 */

import type { GreetingCredentials, Opening } from "../types/index.ts";
import { api } from "./client.ts";
import { getOpeningId, rememberOpening } from "./cache.ts";

interface OpeningsPage { datas: Opening[] }

export async function resolveOpeningId(
  creds: GreetingCredentials,
  applicantId: number | string,
  options: { explicit?: number; quiet?: boolean } = {},
): Promise<number> {
  if (options.explicit) return options.explicit;

  const cached = await getOpeningId(applicantId);
  if (cached) return cached;

  if (!options.quiet) {
    process.stderr.write(`Resolving opening for applicant ${applicantId}...\n`);
  }

  const ops = await api<OpeningsPage>(creds, `/ats/v1.4/workspaces/${creds.workspaceId}/openings`, {
    query: { joined: "JOINED", page: 0, pageSize: 50, sort: "CREATE_DATE_DESC", statuses: "ALL" },
  });
  for (const op of ops.datas) {
    try {
      await api(
        creds,
        `/app/ats/v4.0/workspaces/${creds.workspaceId}/openings/${op.id}/applicants/${applicantId}`,
        { openingId: op.id },
      );
      await rememberOpening(applicantId, op.id);
      return op.id;
    } catch {
      // 404/forbidden — keep scanning
    }
  }
  throw new Error(`Applicant ${applicantId} not found in any opening of workspace ${creds.workspaceId}`);
}
