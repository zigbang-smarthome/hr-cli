import { defineCommand } from "citty";
import { login } from "../../../lib/auth.ts";
import { storeCredentials } from "../../../lib/credentials.ts";
import { handleError } from "../../../lib/errors.ts";

export const loginCommand = defineCommand({
  meta: {
    name: "login",
    description: "Log in to Greeting HR and store credentials",
  },
  args: {
    email: { type: "string", description: "Email (otherwise prompted or from $HR_GREETING_EMAIL)" },
    password: { type: "string", description: "Password (otherwise prompted or from $HR_GREETING_PASSWORD)" },
    "workspace-id": { type: "string", description: "Workspace ID to default to (otherwise picked interactively)" },
  },
  run: async ({ args }) => {
    try {
      const creds = await login({
        email: args.email,
        password: args.password,
        workspaceId: args["workspace-id"] ? Number(args["workspace-id"]) : undefined,
      });
      await storeCredentials(creds);
      const expDate = new Date(creds.exp * 1000);
      const days = Math.floor((creds.exp - Date.now() / 1000) / 86400);
      console.log(`\x1b[32m✓\x1b[0m Authenticated as ${creds.email}`);
      console.log(`  Workspace ID: ${creds.workspaceId}`);
      console.log(`  Token expires: ${expDate.toISOString()} (${days} days)`);
    } catch (e) {
      handleError(e);
    }
  },
});
