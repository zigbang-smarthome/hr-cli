import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";

export const tagsCommand = defineCommand({
  meta: { name: "tags", description: "List tags defined on an opening" },
  args: {
    opening: { type: "positional", description: "Opening ID", required: true },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const openingId = Number(args.opening);
      const data = await api(
        creds,
        `/app/ats/v1.1/workspaces/${creds.workspaceId}/openings/${openingId}/tags`,
        { openingId },
      );
      jsonOut(data);
    } catch (e) {
      handleError(e);
    }
  },
});
