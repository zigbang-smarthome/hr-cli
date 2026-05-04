import { defineCommand } from "citty";
import { listCommand } from "./list.ts";
import { statsCommand } from "./stats.ts";

export const examCommand = defineCommand({
  meta: {
    name: "exam",
    description: "Goorm exams (시험)",
  },
  subCommands: {
    list: listCommand,
    stats: statsCommand,
  },
});
