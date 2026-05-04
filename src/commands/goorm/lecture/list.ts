import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/goorm-credentials.ts";
import { api } from "../../../lib/goorm-client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut, table } from "../../../lib/output.ts";
import type { GoormLectureSummary } from "../../../types/goorm.ts";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List all assessments / lectures (GET /api/lecture/assessment)",
  },
  args: {
    json: { type: "boolean", description: "Output JSON" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const env = await api<{ list: GoormLectureSummary[] }>(creds, "/api/lecture/assessment");
      const list = env.list ?? [];
      if (args.json) return jsonOut(list);
      table(
        list.map((l) => ({
          sequence: l.sequence,
          index: l.index,
          subject: l.subject,
          students: l.student_count,
          owner: l.owner,
          started: l.is_started ? "yes" : "no",
        })),
      );
      console.log(`\n(${list.length} lectures)`);
    } catch (e) {
      handleError(e);
    }
  },
});
