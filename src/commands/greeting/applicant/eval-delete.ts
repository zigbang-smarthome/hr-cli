import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";

export const evalDeleteCommand = defineCommand({
  meta: { name: "eval-delete", description: "Delete an evaluation by content ID (requires a reason)" },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
    contentId: { type: "positional", description: "Evaluation content ID", required: true },
    opening: { type: "string", description: "Opening ID. Auto-resolved if omitted." },
    reason: { type: "string", description: "Reason for deletion", required: true },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const openingId = await resolveOpeningId(creds, args.applicant, {
        explicit: args.opening ? Number(args.opening) : undefined,
      });
      const result = await api(
        creds,
        `/app/ats/evaluations/contents/${args.contentId}/delete`,
        {
          method: "POST",
          body: { reason: args.reason },
          openingId,
          applicantId: args.applicant,
        },
      );
      jsonOut(result ?? { ok: true, removed: args.contentId });
    } catch (e) {
      handleError(e);
    }
  },
});
