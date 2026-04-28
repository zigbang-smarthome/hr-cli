import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut, table } from "../../../lib/output.ts";
import type { Process } from "../../../types/index.ts";

interface ProcessList { datas: Process[] }

export const processesCommand = defineCommand({
  meta: { name: "processes", description: "List hiring stages (processes) for an opening" },
  args: {
    id: { type: "positional", description: "Opening ID", required: true },
    json: { type: "boolean", description: "Output JSON" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const openingId = Number(args.id);
      const data = await api<ProcessList>(
        creds,
        `/app/ats/v3.0/workspaces/${creds.workspaceId}/openings/${openingId}/processes`,
        { openingId },
      );
      if (args.json) return jsonOut(data);
      table(data.datas.map(p => ({ procedure: p.procedure, id: p.id, name: p.name })), ["procedure", "id", "name"]);
    } catch (e) {
      handleError(e);
    }
  },
});
