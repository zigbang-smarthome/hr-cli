#!/usr/bin/env bun
import { defineCommand, runMain } from "citty";
import { greetingCommand } from "./commands/greeting/index.ts";
import { checkForUpdate } from "./lib/update-check.ts";

const main = defineCommand({
  meta: {
    name: "hr",
    description: "CLI for HR systems — currently supports Greeting HR (app.greetinghr.com)",
  },
  subCommands: {
    greeting: greetingCommand,
  },
});

await checkForUpdate();
runMain(main);
