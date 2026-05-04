import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/goorm-credentials.ts";
import { api } from "../../../lib/goorm-client.ts";
import { resolveLectureIndex } from "../../../lib/goorm-resolver.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut, table } from "../../../lib/output.ts";
import type { GoormExamSummary } from "../../../types/goorm.ts";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List exams in a lecture (GET /api/lecture/<index>/admin/exam-list)",
  },
  args: {
    lecture: { type: "positional", required: true, description: "Lecture index or sequence" },
    limit: { type: "string", description: "Page size (default 100)" },
    page: { type: "string", description: "Page number 0-indexed (default 0)" },
    json: { type: "boolean", description: "Output JSON" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const index = await resolveLectureIndex(creds, args.lecture);
      const env = await api<{ result: boolean; data: { data: GoormExamSummary[]; total?: number } }>(
        creds,
        `/api/lecture/${index}/admin/exam-list`,
        {
          query: {
            lecture_index: index,
            limit: args.limit ? Number(args.limit) : 100,
            page: args.page ? Number(args.page) : 0,
            sortBy: "createTime",
            order: "asc",
          },
        },
      );
      const exams = env.data?.data ?? [];
      if (args.json) return jsonOut(exams);
      table(
        exams.map((e) => ({
          sequence: e.sequence,
          index: e.index,
          title: e.title.slice(0, 50),
          category: e.category,
          quizN: undefined, // staticsdata has it
          limit_min: e.limit_time,
          author: e.author?.name,
          groups: e.groups.map((g) => g.groupName).join("/"),
          created: e.create_time?.slice(0, 10),
        })),
      );
      console.log(`\n(${exams.length} exams)`);
    } catch (e) {
      handleError(e);
    }
  },
});
