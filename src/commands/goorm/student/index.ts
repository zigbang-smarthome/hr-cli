import { defineCommand } from "citty";
import { listCommand } from "./list.ts";

export const studentCommand = defineCommand({
  meta: {
    name: "student",
    description: "Goorm assessment students / 응시자",
  },
  subCommands: {
    list: listCommand,
  },
});
