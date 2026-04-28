import { defineCommand } from "citty";
import { authCommand } from "./auth/index.ts";
import { openingCommand } from "./opening/index.ts";
import { applicantCommand } from "./applicant/index.ts";

export const greetingCommand = defineCommand({
  meta: {
    name: "greeting",
    description: "Greeting HR (app.greetinghr.com) — query openings, applicants, resumes",
  },
  subCommands: {
    auth: authCommand,
    opening: openingCommand,
    applicant: applicantCommand,
  },
});
