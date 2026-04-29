import { defineCommand } from "citty";
import { listCommand } from "./list.ts";
import { showCommand } from "./show.ts";
import { documentsCommand } from "./documents.ts";
import { viewCommand } from "./view.ts";
import { notesCommand } from "./notes.ts";
import { noteAddCommand } from "./note-add.ts";
import { noteRemoveCommand } from "./note-remove.ts";
import { evaluationsCommand } from "./evaluations.ts";
import { evalAddCommand } from "./eval-add.ts";
import { evalUpdateCommand } from "./eval-update.ts";
import { evalDeleteCommand } from "./eval-delete.ts";
import { tagsCommand } from "./tags.ts";
import { tagAddCommand } from "./tag-add.ts";
import { tagRemoveCommand } from "./tag-remove.ts";

export const applicantCommand = defineCommand({
  meta: { name: "applicant", description: "Manage applicants" },
  subCommands: {
    list: listCommand,
    show: showCommand,
    documents: documentsCommand,
    view: viewCommand,
    notes: notesCommand,
    "note-add": noteAddCommand,
    "note-remove": noteRemoveCommand,
    evaluations: evaluationsCommand,
    "eval-add": evalAddCommand,
    "eval-update": evalUpdateCommand,
    "eval-delete": evalDeleteCommand,
    tags: tagsCommand,
    "tag-add": tagAddCommand,
    "tag-remove": tagRemoveCommand,
  },
});
