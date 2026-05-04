import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/goorm-credentials.ts";
import { api } from "../../../lib/goorm-client.ts";
import { resolveLectureIndex } from "../../../lib/goorm-resolver.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut, table } from "../../../lib/output.ts";
import type { GoormStudent } from "../../../types/goorm.ts";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List students enrolled in a lecture (GET /api/lecture/<index>/students)",
  },
  args: {
    lecture: { type: "positional", required: true, description: "Lecture index (lec_xxx) or sequence" },
    json: { type: "boolean", description: "Output JSON" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const index = await resolveLectureIndex(creds, args.lecture);
      const env = await api<{ data: GoormStudent[] }>(creds, `/api/lecture/${index}/students`);
      const students = env.data ?? [];
      if (args.json) return jsonOut(students);
      table(students.map((s) => ({ id: s.id, name: s.name })));
      console.log(`\n(${students.length} students)`);
    } catch (e) {
      handleError(e);
    }
  },
});
