import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";
import { parseScore } from "../../../lib/score.ts";

export const evalUpdateCommand = defineCommand({
  meta: { name: "eval-update", description: "Update an existing evaluation by content ID" },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
    contentId: { type: "positional", description: "Evaluation content ID", required: true },
    opening: { type: "string", description: "Opening ID. Auto-resolved if omitted." },
    score: { type: "string", description: "New score. STEP5: 100|75|50|25|0 or aliases 매우적합|적합|보통|부적합|매우부적합 (also: perfect|strong|ok|weak|reject)." },
    comment: { type: "string", description: "New comment" },
    private: { type: "boolean", description: "Mark as private" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const openingId = await resolveOpeningId(creds, args.applicant, {
        explicit: args.opening ? Number(args.opening) : undefined,
      });

      const score = parseScore(args.score);
      const body = {
        evaluationContent: {
          score,
          comment: args.comment ?? "",
          privateEvaluation: !!args.private,
        },
        evaluationContentItems: [],
      };

      const result = await api(
        creds,
        `/app/ats/evaluations/contents/${args.contentId}`,
        {
          method: "PUT",
          body,
          openingId,
          applicantId: args.applicant,
        },
      );
      jsonOut(result ?? { ok: true });
    } catch (e) {
      handleError(e);
    }
  },
});
