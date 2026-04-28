import { defineCommand } from "citty";
import { listCommand } from "./list.ts";
import { showCommand } from "./show.ts";
import { documentsCommand } from "./documents.ts";
import { viewCommand } from "./view.ts";
import { notesCommand } from "./notes.ts";
import { evaluationsCommand } from "./evaluations.ts";

export const applicantCommand = defineCommand({
  meta: { name: "applicant", description: "Manage applicants" },
  subCommands: {
    list: listCommand,
    show: showCommand,
    documents: documentsCommand,
    view: viewCommand,
    notes: notesCommand,
    evaluations: evaluationsCommand,
  },
});
