import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";

const SCORE_ALIASES: Record<string, number> = {
  "매우적합": 100, "매우 적합": 100, "perfect": 100, "highly-suitable": 100,
  "적합": 75, "strong": 75, "suitable": 75,
  "보통": 50, "ok": 50, "average": 50, "neutral": 50,
  "부적합": 25, "weak": 25, "unsuitable": 25,
  "매우부적합": 0, "매우 부적합": 0, "reject": 0, "highly-unsuitable": 0,
};

function parseScore(raw: string | undefined): number | null {
  if (raw === undefined || raw === "") return null;
  const s = raw.trim().toLowerCase();
  if (SCORE_ALIASES[s] !== undefined) return SCORE_ALIASES[s]!;
  if (SCORE_ALIASES[raw.trim()] !== undefined) return SCORE_ALIASES[raw.trim()]!;
  const n = Number(raw);
  if (Number.isFinite(n)) return n;
  throw new Error(`Cannot parse score "${raw}". Use 0-100 or one of: 매우적합|적합|보통|부적합|매우부적합 (or perfect|strong|ok|weak|reject)`);
}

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
