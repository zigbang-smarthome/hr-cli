import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut, table } from "../../../lib/output.ts";
import type { Opening } from "../../../types/index.ts";

interface OpeningsPage {
  page: number;
  pageSize: number;
  totalCount: number;
  datas: Opening[];
}

export const listCommand = defineCommand({
  meta: { name: "list", description: "List openings in your workspace" },
  args: {
    status: {
      type: "string",
      description: "Filter by status (OPEN, CLOSED, etc.). Default: ALL",
      default: "ALL",
    },
    page: { type: "string", default: "0" },
    "page-size": { type: "string", default: "50" },
    json: { type: "boolean", description: "Output JSON" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const data = await api<OpeningsPage>(creds, `/ats/v1.4/workspaces/${creds.workspaceId}/openings`, {
        query: {
          joined: "JOINED",
          page: args.page,
          pageSize: args["page-size"],
          sort: "CREATE_DATE_DESC",
          statuses: args.status,
        },
      });
      if (args.json) return jsonOut(data);
      table(data.datas.map(o => ({ id: o.id, status: o.status, title: o.title })), ["id", "status", "title"]);
      console.log(`\n(${data.datas.length} of ${data.totalCount})`);
    } catch (e) {
      handleError(e);
    }
  },
});
