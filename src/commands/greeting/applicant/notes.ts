import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";

export const notesCommand = defineCommand({
  meta: { name: "notes", description: "List internal notes (memos) for an applicant" },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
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
        `/ats/v1.1/workspaces/${creds.workspaceId}/openings/${openingId}/applicants/${args.applicant}/memos`,
        { openingId },
      );
      jsonOut(data);
    } catch (e) {
      handleError(e);
    }
  },
});
