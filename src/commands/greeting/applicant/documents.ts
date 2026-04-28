import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/credentials.ts";
import { api } from "../../../lib/client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut, table } from "../../../lib/output.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ApplicantDocument } from "../../../types/index.ts";

interface DocumentsResp { documents: ApplicantDocument[] }

export const documentsCommand = defineCommand({
  meta: { name: "documents", description: "List or download applicant documents (resume PDFs, etc.)" },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
    opening: { type: "string", description: "Opening ID. Auto-resolved from cache or by scanning if omitted." },
    download: { type: "string", description: "Download to this directory" },
    json: { type: "boolean", description: "Output JSON listing" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const openingId = await resolveOpeningId(creds, args.applicant, {
        explicit: args.opening ? Number(args.opening) : undefined,
      });
      const data = await api<DocumentsResp>(
        creds,
        `/ats/v2.3/workspaces/${creds.workspaceId}/openings/${openingId}/applicants/${args.applicant}/documents`,
        { openingId },
      );

      if (args.download) {
        const dir = args.download;
        await mkdir(dir, { recursive: true });
        for (const doc of data.documents) {
          const url = doc.originalDocument.url;
          const fileName = doc.originalDocument.fileName;
          const dest = join(dir, fileName);
          process.stdout.write(`Downloading ${fileName}... `);
          const res = await fetch(url);
          if (!res.ok) {
            console.log(`\x1b[31mfailed (HTTP ${res.status})\x1b[0m`);
            continue;
          }
          const buf = Buffer.from(await res.arrayBuffer());
          await writeFile(dest, buf);
          console.log(`\x1b[32mok\x1b[0m → ${dest} (${buf.length} bytes)`);
        }
        return;
      }

      if (args.json) return jsonOut(data);
      table(
        data.documents.map(d => ({
          name: d.name,
          fileName: d.originalDocument.fileName,
          id: d.originalDocument._id,
        })),
        ["name", "fileName", "id"],
      );
    } catch (e) {
      handleError(e);
    }
  },
});
