import { defineCommand } from "citty";
import { listCommand } from "./list.ts";
import { showCommand } from "./show.ts";

export const lectureCommand = defineCommand({
  meta: {
    name: "lecture",
    description: "Goorm assessments / lectures",
  },
  subCommands: {
    list: listCommand,
    show: showCommand,
  },
});
