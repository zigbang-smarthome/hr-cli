import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut, table, formatKstDate } from "../../../lib/output.ts";
import { rememberMany } from "../../../lib/cache.ts";
import type { ApplicantDetail, Process, Opening } from "../../../types/index.ts";

interface ProcessList { datas: Process[] }
interface OpeningsPage { datas: Opening[] }
interface KanbanIdsResp { ids?: number[]; datas?: number[] }

const STATUSES = ["SUBMIT", "PASS", "REJECT", "PENDING", "RECRUITED"] as const;
type StatusValue = (typeof STATUSES)[number];

interface ListRow {
  openingId: number;
  openingTitle: string;
  applicantId: number;
  process: string;
  status: string;
  name: string;
  email: string;
  phone: string | null;
  submitDate: string;
  refererName: string | null;
}

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List applicants with optional opening / since / status filters",
  },
  args: {
    opening: { type: "string", description: "Opening ID. Omit to scan all OPEN openings." },
    since: {
      type: "string",
      description: "ISO date (e.g. 2026-04-28). Includes applicants with submitDate >= midnight KST of given date.",
    },
    status: {
      type: "string",
      description: `Process status filter: ${STATUSES.join("|")}. Default: SUBMIT`,
      default: "SUBMIT",
    },
    "process-id": { type: "string", description: "Single process stage ID. Default: all stages." },
    json: { type: "boolean", description: "Output JSON" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();

      const sinceTs = args.since
        ? Date.parse(`${args.since}T00:00:00+09:00`)
        : -Infinity;
      if (args.since && Number.isNaN(sinceTs)) {
        throw new Error(`Invalid --since date: ${args.since}`);
      }

      const status = args.status as StatusValue;
      if (!STATUSES.includes(status)) {
        throw new Error(`Invalid --status: ${status}. Allowed: ${STATUSES.join(", ")}`);
      }

      const openings: { id: number; title: string }[] = args.opening
        ? [{ id: Number(args.opening), title: `(${args.opening})` }]
        : (await api<OpeningsPage>(creds, `/ats/v1.4/workspaces/${creds.workspaceId}/openings`, {
            query: { joined: "JOINED", page: 0, pageSize: 50, sort: "CREATE_DATE_DESC", statuses: "OPEN" },
          })).datas.map(o => ({ id: o.id, title: o.title }));

      const out: ListRow[] = [];

      for (const op of openings) {
        const procs = (await api<ProcessList>(
          creds,
          `/app/ats/v3.0/workspaces/${creds.workspaceId}/openings/${op.id}/processes`,
          { openingId: op.id },
        )).datas;

        const targetProcs = args["process-id"]
          ? procs.filter(p => p.id === Number(args["process-id"]))
          : procs;

        for (const proc of targetProcs) {
          const ids = await api<KanbanIdsResp>(
            creds,
            `/app/ats/v5.0/workspaces/${creds.workspaceId}/openings/${op.id}/kanban-id`,
            {
              query: { processId: proc.id, status, sorts: "SUBMIT_DATE_DESC,ID_ASC" },
              openingId: op.id,
            },
          );
          const arr = ids.ids ?? ids.datas ?? [];
          // Populate cache for every applicant we saw, so future show/documents/etc.
          // don't need --opening.
          await rememberMany(arr.map(aid => ({ applicantId: aid, openingId: op.id })));
          for (const aid of arr) {
            const detail = await api<ApplicantDetail>(
              creds,
              `/app/ats/v4.0/workspaces/${creds.workspaceId}/openings/${op.id}/applicants/${aid}`,
              { openingId: op.id },
            );
            const ts = Date.parse(detail.applicantInfo.submitDate);
            if (ts < sinceTs) continue;
            out.push({
              openingId: op.id,
              openingTitle: op.title,
              applicantId: detail.applicantInfo.id,
              process: detail.processInfo.name,
              status: detail.applicantInfo.status,
              name: detail.applicantInfo.name,
              email: detail.applicantInfo.email,
              phone: detail.applicantInfo.phone,
              submitDate: detail.applicantInfo.submitDate,
              refererName: detail.applicantInfo.refererName,
            });
          }
        }
      }

      out.sort((a, b) => Date.parse(b.submitDate) - Date.parse(a.submitDate));

      if (args.json) return jsonOut(out);
      table(
        out.map(r => ({
          submitted: formatKstDate(r.submitDate),
          opening: r.openingId,
          applicant: r.applicantId,
          name: r.name,
          email: r.email,
          phone: r.phone ?? "",
          stage: r.process,
          source: r.refererName ?? "",
        })),
        ["submitted", "opening", "applicant", "name", "email", "phone", "stage", "source"],
      );
      console.log(`\n(${out.length} applicants)`);
    } catch (e) {
      handleError(e);
    }
  },
});
