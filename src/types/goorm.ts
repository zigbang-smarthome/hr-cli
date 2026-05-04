export interface GoormCookie {
  name: string;
  value: string;
  domain: string;
  path: string;
  expires: number; // unix seconds, -1 for session
  httpOnly: boolean;
  secure: boolean;
  sameSite?: "Lax" | "Strict" | "None";
}

export interface GoormCredentials {
  channel: string; // e.g. "zigbang"
  email?: string;
  cookies: GoormCookie[];
  capturedAt: number; // unix seconds
}

export interface GoormJwtPayload {
  exp: number;
  TokenType: string;
  id: string;
  email: string;
  createdate: number;
  sessionid: string;
  TTL: number;
}

/** /api/lecture/assessment item */
export interface GoormLectureSummary {
  _id: string;
  index: string;
  type: number;
  subject: string;
  coverImage?: string;
  id: string;
  student_count: number;
  educator_count: number;
  is_started: boolean;
  difficulty: number;
  url_slug: string;
  sequence: number;
  owner: string;
  create_time: string;
}

export interface GoormLectureDetail {
  _id: string;
  index: string;
  subject: string;
  description?: string;
  contents?: string;
  url_slug: string;
  sequence: number;
  // … many more fields, kept loose
  [k: string]: unknown;
}

export interface GoormStudent {
  id: string; // <user>_<id>-lec_<index>-_link
  name: string;
}

/** Group an exam is opened to. */
export interface GoormExamGroup {
  groupIndex: string;
  groupName: string;
}

export interface GoormExamAuthor {
  id: string;
  name: string;
  email: string;
}

/** /api/lecture/<index>/admin/exam-list item */
export interface GoormExamSummary {
  index: string;
  url_slug: string;
  sequence: number;
  title: string;
  category: string;
  author: GoormExamAuthor;
  start_date: string | null;
  end_date: string | null;
  limit_time: number; // minutes
  status: number;
  type: number;
  groups: GoormExamGroup[];
  opened: string[]; // group indexes
  create_time: string;
  allow_exceed_deadline: boolean;
}

/** /api/exam/staticsdata response: { [exam_index]: GoormExamStats } */
export interface GoormExamStats {
  exam_index: string;
  title: string;
  category: string;
  quizLength: number;
  submit_number: number;
  total_number: number;
  submit_rate: string; // "95%"
  avg_score: number;
}

export interface GoormGroupStudent {
  _id: string;
  role: string;
  user_id: string;
}

export interface GoormGroupSummary {
  _id: string;
  index: string;
  name: string;
  lecture_index: string;
  student_count: number;
  educator_count: number;
  students: GoormGroupStudent[];
  educators: GoormGroupStudent[];
}

export interface GoormMessageTemplate {
  _id: string;
  name: string;
  scope: number;
  type: number;
  template: { title: string; message: string };
  channelIndex: string;
  ownerId: string;
  id: string;
}
