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
