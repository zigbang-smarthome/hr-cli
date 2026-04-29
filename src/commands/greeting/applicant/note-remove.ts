import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";

export const noteRemoveCommand = defineCommand({
  meta: { name: "note-remove", description: "Delete an internal note (memo) by memoId. Use `applicant notes <id>` to find memo IDs." },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
    memoId: { type: "positional", description: "Memo ID to delete", required: true },
    opening: { type: "string", description: "Opening ID. Auto-resolved from cache or by scanning if omitted." },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const openingId = await resolveOpeningId(creds, args.applicant, {
        explicit: args.opening ? Number(args.opening) : undefined,
      });
      const data = await api(
        creds,
        `/ats/v1.1/workspaces/${creds.workspaceId}/openings/${openingId}/applicants/${args.applicant}/memos/${args.memoId}`,
        {
          method: "DELETE",
          openingId,
          applicantId: args.applicant,
        },
      );
      jsonOut(data ?? { ok: true, removed: args.memoId });
    } catch (e) {
      handleError(e);
    }
  },
});
