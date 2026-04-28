import { defineCommand } from "citty";
import { loadCredentials, credentialsPath } from "../../../lib/credentials.ts";

export const statusCommand = defineCommand({
  meta: {
    name: "status",
    description: "Show stored credentials status",
  },
  run: async () => {
    const creds = await loadCredentials();
    if (!creds) {
      console.log(`Not logged in (no credentials at ${credentialsPath()})`);
      process.exit(1);
    }
    const now = Math.floor(Date.now() / 1000);
    const days = (creds.exp - now) / 86400;
    const status = creds.exp <= now ? "\x1b[31mEXPIRED\x1b[0m" : `\x1b[32mvalid\x1b[0m (${Math.floor(days)} days left)`;
    console.log(`Email: ${creds.email}`);
    console.log(`Workspace: ${creds.workspaceId}`);
    console.log(`Token: ${status}`);
    console.log(`Stored at: ${credentialsPath()}`);
  },
});
