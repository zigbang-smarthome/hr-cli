import { defineCommand } from "citty";
import { requireCredentials } from "../../../lib/goorm-credentials.ts";
import { api } from "../../../lib/goorm-client.ts";
import { handleError } from "../../../lib/errors.ts";
import { jsonOut, table } from "../../../lib/output.ts";
import type { GoormMessageTemplate } from "../../../types/goorm.ts";

export const templatesCommand = defineCommand({
  meta: {
    name: "templates",
    description: "List message templates (e.g. 코테 발송용) (GET /api/message/template/list)",
  },
  args: {
    json: { type: "boolean", description: "Output JSON" },
    show: { type: "string", description: "Print full body for template by id or _id" },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const env = await api<{ data: { channel?: GoormMessageTemplate[]; user?: GoormMessageTemplate[] } }>(
        creds,
        "/api/message/template/list",
      );
      const all = [...(env.data?.channel ?? []), ...(env.data?.user ?? [])];
      if (args.show) {
        const t = all.find((x) => x.id === args.show || x._id === args.show);
        if (!t) {
          console.error(`✗ template not found: ${args.show}`);
          process.exit(3);
        }
        if (args.json) return jsonOut(t);
        console.log(`Name: ${t.name}`);
        console.log(`Title: ${t.template.title}`);
        console.log(`---`);
        console.log(t.template.message);
        return;
      }
      if (args.json) return jsonOut(all);
      table(
        all.map((t) => ({
          id: t.id,
          name: t.name.slice(0, 50),
          title: t.template.title.slice(0, 50),
          scope: t.scope,
        })),
      );
      console.log(`\n(${all.length} templates)`);
    } catch (e) {
      handleError(e);
    }
  },
});
