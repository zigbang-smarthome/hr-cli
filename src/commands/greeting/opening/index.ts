import { defineCommand } from "citty";
import { listCommand } from "./list.ts";
import { showCommand } from "./show.ts";
import { processesCommand } from "./processes.ts";
import { tagsCommand } from "./tags.ts";

export const openingCommand = defineCommand({
  meta: { name: "opening", description: "Manage openings" },
  subCommands: {
    list: listCommand,
    show: showCommand,
    processes: processesCommand,
    tags: tagsCommand,
  },
});
