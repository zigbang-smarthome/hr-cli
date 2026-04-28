import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut } from "../../../lib/output.ts";

interface AbstractInfo {
  id: number;
  title: string;
  status: string;
  detail?: string;
  [k: string]: unknown;
}

export const showCommand = defineCommand({
  meta: { name: "show", description: "Show opening details (abstract-info)" },
  args: {
    id: { type: "positional", description: "Opening ID", required: true },
    json: { type: "boolean", description: "Output JSON (default)" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const openingId = Number(args.id);
      const info = await api<AbstractInfo>(
        creds,
        `/app/ats/v1.4/workspaces/${creds.workspaceId}/openings/${openingId}/abstract-info`,
        { openingId },
      );
      jsonOut(info);
    } catch (e) {
      handleError(e);
    }
  },
});
