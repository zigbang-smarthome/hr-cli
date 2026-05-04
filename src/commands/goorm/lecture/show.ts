import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/goorm-credentials.ts";
import { api } from "../../../lib/goorm-client.ts";
import { resolveLectureIndex } from "../../../lib/goorm-resolver.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import type { GoormLectureDetail } from "../../../types/goorm.ts";

export const showCommand = defineCommand({
  meta: {
    name: "show",
    description: "Show lecture detail (GET /api/lecture/<index>). Accepts index or sequence.",
  },
  args: {
    lecture: { type: "positional", required: true, description: "Lecture index (lec_xxx) or sequence" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const index = await resolveLectureIndex(creds, args.lecture);
      const detail = await api<GoormLectureDetail>(creds, `/api/lecture/${index}`);
      jsonOut(detail);
    } catch (e) {
      handleError(e);
    }
  },
});
