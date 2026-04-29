import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";
import { parseScore } from "../../../lib/score.ts";

interface ProcessEval {
  currentProcess: boolean;
  id: number;
  name: string;
  evaluation: { id: number; totalScoreType: string } | null;
}

export const evalAddCommand = defineCommand({
  meta: { name: "eval-add", description: "Submit an evaluation (score + comment) for an applicant. Defaults to the current process's evaluation paper." },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
    opening: { type: "string", description: "Opening ID. Auto-resolved if omitted." },
    score: { type: "string", description: "Score. STEP5: 100|75|50|25|0 or aliases 매우적합|적합|보통|부적합|매우부적합 (also: perfect|strong|ok|weak|reject). STEP100: 0-100. Empty = no score." },
    comment: { type: "string", description: "Free-form comment", default: "" },
    private: { type: "boolean", description: "Mark evaluation as private (visible only to assigned evaluators)" },
    evaluation: { type: "string", description: "Evaluation ID. If omitted, the current-process evaluation is used." },
    process: { type: "string", description: "Process ID. If omitted, paired with --evaluation auto-resolution." },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const openingId = await resolveOpeningId(creds, args.applicant, {
        explicit: args.opening ? Number(args.opening) : undefined,
      });

      let evaluationId = args.evaluation ? Number(args.evaluation) : 0;
      let processId = args.process ? Number(args.process) : 0;

      if (!evaluationId || !processId) {
        const data = await api<{ processEvaluations: ProcessEval[] }>(
          creds,
          `/app/ats/evaluations/contents`,
          { query: { applicantId: args.applicant }, openingId },
        );
        const current = data.processEvaluations.find(p => p.currentProcess && p.evaluation);
        if (!current?.evaluation) {
          throw new Error("No current-process evaluation found. Pass --evaluation and --process explicitly.");
        }
        evaluationId = evaluationId || current.evaluation.id;
        processId = processId || current.id;
      }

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
        `/app/ats/evaluations/${evaluationId}/contents`,
        {
          method: "POST",
          body: { ...body, processId, applicantId: Number(args.applicant), evaluationId },
          openingId,
          applicantId: args.applicant,
        },
      );
      jsonOut(result ?? { ok: true, evaluationId, processId });
    } catch (e) {
      handleError(e);
    }
  },
});
