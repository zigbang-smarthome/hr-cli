import { defineCommand } from "citty";
import { listCommand } from "./list.ts";

export const groupCommand = defineCommand({
  meta: {
    name: "group",
    description: "Goorm student groups (Frontend/Backend Engineer 등)",
  },
  subCommands: {
    list: listCommand,
  },
});
