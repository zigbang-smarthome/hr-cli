import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/goorm-credentials.ts";
import { api } from "../../../lib/goorm-client.ts";
import { resolveLectureIndex } from "../../../lib/goorm-resolver.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut, table } from "../../../lib/output.ts";
import type { GoormGroupSummary } from "../../../types/goorm.ts";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List student groups in a lecture (GET /api/lecture/<index>/groups)",
  },
  args: {
    lecture: { type: "positional", required: true, description: "Lecture index or sequence" },
    json: { type: "boolean", description: "Output JSON" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const index = await resolveLectureIndex(creds, args.lecture);
      const groups = await api<GoormGroupSummary[]>(creds, `/api/lecture/${index}/groups`);
      if (args.json) return jsonOut(groups);
      table(
        groups.map((g) => ({
          index: g.index,
          name: g.name,
          students: g.student_count,
          educators: g.educator_count,
        })),
      );
      console.log(`\n(${groups.length} groups, ${groups.reduce((s, g) => s + g.student_count, 0)} students total)`);
    } catch (e) {
      handleError(e);
    }
  },
});
