import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";

export const tagRemoveCommand = defineCommand({
  meta: { name: "tag-remove", description: "Remove a tag from an applicant by tagId (use `applicant tags <id>` to find tag IDs)" },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
    tagId: { type: "positional", description: "Tag ID to remove", required: true },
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
        `/app/ats/v1.1/workspaces/${creds.workspaceId}/openings/${openingId}/applicants/${args.applicant}/tags/${args.tagId}`,
        {
          method: "DELETE",
          openingId,
          applicantId: args.applicant,
          headers: { "X-Api-Version": "1.0" },
        },
      );
      jsonOut(data ?? { ok: true, removed: args.tagId });
    } catch (e) {
      handleError(e);
    }
  },
});
