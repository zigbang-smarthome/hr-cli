import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/goorm-credentials.ts";
import { api } from "../../../lib/goorm-client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut, table } from "../../../lib/output.ts";
import type { GoormExamStats, GoormLectureSummary } from "../../../types/goorm.ts";

export const statsCommand = defineCommand({
  meta: {
    name: "stats",
    description: "Per-exam stats (submit_rate, avg_score) for a lecture (GET /api/exam/staticsdata)",
  },
  args: {
    lecture: { type: "positional", required: true, description: "Lecture index or sequence" },
    json: { type: "boolean", description: "Output JSON" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      // staticsdata wants both sequence (number) and index — resolve from lecture list
      const env = await api<{ list: GoormLectureSummary[] }>(creds, "/api/lecture/assessment");
      const lec =
        env.list.find((l) => l.index === args.lecture) ??
        env.list.find((l) => l.sequence === Number(args.lecture)) ??
        env.list.find((l) => l.url_slug === args.lecture);
      if (!lec) {
        console.error(`✗ lecture not found: ${args.lecture}`);
        process.exit(3);
      }
      const stats = await api<Record<string, GoormExamStats>>(creds, "/api/exam/staticsdata", {
        query: { lectureSequence: lec.sequence, lectureIndex: lec.index, page: 0 },
      });
      const rows = Object.values(stats);
      if (args.json) return jsonOut(rows);
      table(
        rows.map((s) => ({
          exam_index: s.exam_index,
          title: s.title.slice(0, 45),
          quiz: s.quizLength,
          submit: `${s.submit_number}/${s.total_number}`,
          rate: s.submit_rate,
          avg: s.avg_score,
        })),
      );
      console.log(`\n(${rows.length} exams)`);
    } catch (e) {
      handleError(e);
    }
  },
});
