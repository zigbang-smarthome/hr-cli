import { defineCommand } from "citty";
import { login } from "../../../lib/goorm-auth.ts";
import { storeCredentials, decodeAccountsJwt } from "../../../lib/goorm-credentials.ts";
import { handleError } from "../../../lib/errors.ts";

export const loginCommand = defineCommand({
  meta: {
    name: "login",
    description: "Log in to goorm via Google OAuth (opens Chromium)",
  },
  args: {
    channel: {
      type: "string",
      description: "Channel slug (e.g. 'zigbang' for zigbang.goorm.io)",
      default: "zigbang",
    },
    timeout: {
      type: "string",
      description: "Login timeout in seconds (default 600)",
    },
  },
  run: async ({ args }) => {
    try {
      const creds = await login({
        channel: args.channel,
        timeoutSec: args.timeout ? Number(args.timeout) : undefined,
      });
      await storeCredentials(creds);
      const jwt = decodeAccountsJwt(creds);
      console.log(`\x1b[32m✓\x1b[0m Authenticated to ${creds.channel}.goorm.io`);
      if (creds.email) console.log(`  Account: ${creds.email}`);
      if (jwt) {
        const expDate = new Date(jwt.exp * 1000);
        const days = Math.floor((jwt.exp - Date.now() / 1000) / 86400);
        console.log(`  goormaccounts.sid expires: ${expDate.toISOString()} (${days} days)`);
      }
      console.log(`  Cookies stored: ${creds.cookies.length}`);
    } catch (e) {
      handleError(e);
    }
  },
});
