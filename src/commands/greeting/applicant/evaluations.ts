import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";

export const evaluationsCommand = defineCommand({
  meta: { name: "evaluations", description: "Show per-process evaluations and scores" },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
    opening: { type: "string", description: "Opening ID. Auto-resolved from cache or by scanning if omitted." },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const openingId = await resolveOpeningId(creds, args.applicant, {
        explicit: args.opening ? Number(args.opening) : undefined,
      });
      const data = await api(
        creds,
        `/app/ats/evaluations/contents`,
        { query: { applicantId: args.applicant }, openingId },
      );
      jsonOut(data);
    } catch (e) {
      handleError(e);
    }
  },
});
