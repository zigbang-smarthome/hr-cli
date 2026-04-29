import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";

export const noteAddCommand = defineCommand({
  meta: { name: "note-add", description: "Add an internal note (memo) to an applicant. Reads memo body from --message, --file, or stdin." },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
    opening: { type: "string", description: "Opening ID. Auto-resolved from cache or by scanning if omitted." },
    message: { type: "string", description: "Memo body inline" },
    file: { type: "string", description: "Read memo body from file (use '-' for stdin)" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const openingId = await resolveOpeningId(creds, args.applicant, {
        explicit: args.opening ? Number(args.opening) : undefined,
      });

      let memo = args.message;
      if (!memo && args.file) {
        if (args.file === "-") {
          memo = await Bun.stdin.text();
        } else {
          memo = await Bun.file(args.file).text();
        }
      }
      if (!memo && !process.stdin.isTTY) {
        memo = await Bun.stdin.text();
      }
      if (!memo) throw new Error("Memo body required (--message, --file, or pipe via stdin)");

      const data = await api(
        creds,
        `/ats/v1.1/workspaces/${creds.workspaceId}/openings/${openingId}/applicants/${args.applicant}/memo`,
        {
          method: "POST",
          body: { memo: memo.trim(), fileName: null },
          openingId,
          applicantId: args.applicant,
        },
      );
      jsonOut(data ?? { ok: true });
    } catch (e) {
      handleError(e);
    }
  },
});
