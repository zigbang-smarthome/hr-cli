import { defineCommand } from "citty";
import { templatesCommand } from "./templates.ts";

export const messageCommand = defineCommand({
  meta: {
    name: "message",
    description: "Goorm message templates (코테 발송 등)",
  },
  subCommands: {
    templates: templatesCommand,
  },
});
