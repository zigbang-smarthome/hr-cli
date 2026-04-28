import { defineCommand } from "citty";
import { removeCredentials, credentialsPath } from "../../../lib/credentials.ts";

export const logoutCommand = defineCommand({
  meta: {
    name: "logout",
    description: "Remove stored credentials",
  },
  run: async () => {
    const removed = await removeCredentials();
    if (removed) console.log(`\x1b[32m✓\x1b[0m Removed ${credentialsPath()}`);
    else console.log(`(nothing to remove at ${credentialsPath()})`);
  },
});
