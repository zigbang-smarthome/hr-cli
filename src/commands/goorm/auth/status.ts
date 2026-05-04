import { defineCommand } from "citty";
import { loadCredentials, decodeAccountsJwt, credentialsPath } from "../../../lib/goorm-credentials.ts";

export const statusCommand = defineCommand({
  meta: {
    name: "status",
    description: "Show stored goorm credentials state",
  },
  run: async () => {
    const creds = await loadCredentials();
    if (!creds) {
      console.log("Not authenticated.");
      console.log("Run: hr goorm auth login");
      process.exit(1);
    }
    console.log(`Channel: ${creds.channel}`);
    if (creds.email) console.log(`Account: ${creds.email}`);
    console.log(`Cookies: ${creds.cookies.length}`);
    console.log(`Captured at: ${new Date(creds.capturedAt * 1000).toISOString()}`);

    const jwt = decodeAccountsJwt(creds);
    if (jwt) {
      const now = Math.floor(Date.now() / 1000);
      const days = (jwt.exp - now) / 86400;
      const status =
        jwt.exp <= now
          ? "\x1b[31mexpired\x1b[0m"
          : days < 3
          ? `\x1b[33mvalid\x1b[0m (${Math.floor(days)} days left — re-login soon)`
          : `\x1b[32mvalid\x1b[0m (${Math.floor(days)} days left)`;
      console.log(`goormaccounts.sid: ${status}`);
      console.log(`  expires: ${new Date(jwt.exp * 1000).toISOString()}`);
    } else {
      console.log("goormaccounts.sid: \x1b[33mmissing\x1b[0m (cookie set may be incomplete)");
    }
    console.log(`Stored at: ${credentialsPath()}`);
  },
});
