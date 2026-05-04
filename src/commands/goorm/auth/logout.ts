import { defineCommand } from "citty";
import { removeCredentials, credentialsPath } from "../../../lib/goorm-credentials.ts";

export const logoutCommand = defineCommand({
  meta: {
    name: "logout",
    description: "Remove stored goorm credentials",
  },
  run: async () => {
    const removed = await removeCredentials();
    if (removed) {
      console.log(`\x1b[32m✓\x1b[0m Removed ${credentialsPath()}`);
    } else {
      console.log("(no credentials to remove)");
    }
  },
});
