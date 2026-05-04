#!/usr/bin/env bun
import { defineCommand, runMain } from "citty";
import { greetingCommand } from "./commands/greeting/index.ts";
import { goormCommand } from "./commands/goorm/index.ts";
import { checkForUpdate } from "./lib/update-check.ts";

const main = defineCommand({
  meta: {
    name: "hr",
    description: "CLI for HR systems — Greeting HR (app.greetinghr.com), goorm (goorm.io)",
  },
  subCommands: {
    greeting: greetingCommand,
    goorm: goormCommand,
  },
});

await checkForUpdate();
runMain(main);
