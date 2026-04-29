import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";

export const tagAddCommand = defineCommand({
  meta: { name: "tag-add", description: "Attach one or more tags to an applicant (creates tags that don't exist yet)" },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
    tags: { type: "positional", description: "Tag name(s). Pass multiple separated by spaces.", required: true },
    opening: { type: "string", description: "Opening ID. Auto-resolved from cache or by scanning if omitted." },
  },
  run: async ({ args, rawArgs }) => {
    try {
      const creds = await requireCredentials();
      const openingId = await resolveOpeningId(creds, args.applicant, {
        explicit: args.opening ? Number(args.opening) : undefined,
      });
      // Collect all positional tag names (citty only binds the first to args.tags)
      const positionals = (rawArgs ?? []).filter((a: string) => !a.startsWith("-"));
      const tagNames = positionals.slice(1); // first positional is applicantId
      if (tagNames.length === 0) throw new Error("At least one tag name required");
      const body = { tags: tagNames.map(t => ({ tag: t.trim() })) };
      const data = await api(
        creds,
        `/app/ats/v1.1/workspaces/${creds.workspaceId}/openings/${openingId}/applicants/${args.applicant}/tags`,
        {
          method: "POST",
          body,
          openingId,
          applicantId: args.applicant,
          headers: { "X-Api-Version": "1.0" },
        },
      );
      jsonOut(data ?? { ok: true, added: tagNames });
    } catch (e) {
      handleError(e);
    }
  },
});
