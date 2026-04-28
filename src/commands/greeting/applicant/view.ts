import { defineCommand } from "citty";
import { spawn } from "node:child_process";
import { requireCredentials } from "../../../lib/credentials.ts";
import { handleError } from "../../../lib/errors.ts";
import { resolveOpeningId } from "../../../lib/resolver.ts";

const GROUP_ID = 1724; // zigbang group; matches the Slack notification links

function openInBrowser(url: string): void {
  const cmd = process.platform === "darwin"
    ? "open"
    : process.platform === "win32"
      ? "cmd"
      : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  const child = spawn(cmd, args, { detached: true, stdio: "ignore" });
  child.unref();
}

export const viewCommand = defineCommand({
  meta: {
    name: "view",
    description: "Open applicant page in default browser (Greeting HR portal)",
  },
  args: {
    applicant: { type: "positional", description: "Applicant ID", required: true },
    opening: { type: "string", description: "Opening ID. Auto-resolved from cache or by scanning if omitted." },
    "group-id": { type: "string", description: `Group ID (default: ${GROUP_ID})` },
  },
  run: async ({ args }) => {
    try {
      const creds = await requireCredentials();
      const groupId = args["group-id"] ? Number(args["group-id"]) : GROUP_ID;
      const applicantId = Number(args.applicant);
      const openingId = await resolveOpeningId(creds, applicantId, {
        explicit: args.opening ? Number(args.opening) : undefined,
      });
      const url = `https://app.greetinghr.com/external?groupId=${groupId}&openingId=${openingId}&applicant=${applicantId}&command=open_applicant`;
      openInBrowser(url);
      console.log(`\x1b[32m✓\x1b[0m Opened ${url}`);
    } catch (e) {
      handleError(e);
    }
  },
});
