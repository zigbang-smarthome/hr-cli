import { defineCommand } from "citty";
import { authCommand } from "./auth/index.ts";
import { lectureCommand } from "./lecture/index.ts";
import { studentCommand } from "./student/index.ts";
import { examCommand } from "./exam/index.ts";
import { groupCommand } from "./group/index.ts";
import { messageCommand } from "./message/index.ts";

export const goormCommand = defineCommand({
  meta: {
    name: "goorm",
    description: "goorm.io 코딩테스트 플랫폼 (zigbang.goorm.io)",
  },
  subCommands: {
    auth: authCommand,
    lecture: lectureCommand,
    student: studentCommand,
    exam: examCommand,
    group: groupCommand,
    message: messageCommand,
  },
});
