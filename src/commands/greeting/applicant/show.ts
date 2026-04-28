import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";
import type { ApplicantDetail, ApplicantDocument } from "../../../types/index.ts";

export const showCommand = defineCommand({
  meta: { name: "show", description: "Show full applicant detail (aggregates all info tabs)" },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
    opening: { type: "string", description: "Opening ID. Auto-resolved from cache or by scanning if omitted." },
    minimal: { type: "boolean", description: "Only fetch basic detail (faster)" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const openingId = await resolveOpeningId(creds, args.applicant, {
        explicit: args.opening ? Number(args.opening) : undefined,
      });
      const A = args.applicant;
      const W = creds.workspaceId;

      const detail = await api<ApplicantDetail>(
        creds,
        `/app/ats/v4.0/workspaces/${W}/openings/${openingId}/applicants/${A}`,
        { openingId },
      );

      if (args.minimal) {
        jsonOut(detail);
        return;
      }

      // Fetch the rest in parallel — failures don't abort
      const [tags, memos, evaluations, meetings, duplicated, recommendation, documents] = await Promise.allSettled([
        api(creds, `/ats/v1.1/workspaces/${W}/openings/${openingId}/applicants/${A}/tags`, { openingId }),
        api(creds, `/ats/v1.1/workspaces/${W}/openings/${openingId}/applicants/${A}/memos`, { openingId }),
        api(creds, `/app/ats/evaluations/contents`, { query: { applicantId: A }, openingId }),
        api(creds, `/ats/v2.0/workspaces/${W}/meetings/applicants/details`, { query: { applicantIds: A } }),
        api(creds, `/ats/v1.1/workspaces/${W}/openings/${openingId}/applicants/${A}/duplicated/applicant-info`, { openingId }),
        api(creds, `/ats/v1.0/workspaces/${W}/openings/${openingId}/applicants/${A}/recommendation-info/exist`, { openingId }),
        api<{ documents: ApplicantDocument[] }>(creds, `/ats/v2.3/workspaces/${W}/openings/${openingId}/applicants/${A}/documents`, { openingId }),
      ]);

      const pick = <T>(r: PromiseSettledResult<T>): T | { _error: string } =>
        r.status === "fulfilled" ? r.value : { _error: String((r.reason as Error)?.message ?? r.reason) };

      jsonOut({
        ...detail,
        tags: pick(tags),
        memos: pick(memos),
        evaluations: pick(evaluations),
        meetings: pick(meetings),
        duplicated: pick(duplicated),
        recommendationExists: pick(recommendation),
        documents: pick(documents),
      });
    } catch (e) {
      handleError(e);
    }
  },
});
