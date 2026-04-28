export interface GreetingCredentials {
  email: string;
  workspaceId: number;
  accessToken: string;
  exp: number; // unix seconds
}

export interface JwtPayload {
  iss: string;
  iat: number;
  exp: number;
  aud: string;
  sub: string;
  "greetinghr.com/user_id": number;
  "greetinghr.com/token_id": string;
  "greetinghr.com/token_platform": string;
  "greetinghr.com/connection": string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message: string | null;
  errorCode: string | null;
}

export interface Opening {
  id: number;
  title: string;
  status: "OPEN" | "CLOSED" | "DRAFT" | string;
}

export interface Process {
  id: number;
  name: string;
  procedure: number;
  icon: string | null;
}

export interface ApplicantInfo {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  quickNote: string | null;
  submitDate: string; // ISO
  refererName: string | null;
  isLock: boolean;
  rejectDetail: unknown;
  status: string;
  passDate: string | null;
  expireDate: string | null;
}

export interface ApplicantDetail {
  applicantInfo: ApplicantInfo;
  tagInfos: unknown[];
  processInfo: { id: number; name: string; icon: string | null };
  avgScoreInfo: unknown;
  evaluationInfo: unknown;
}

export interface ApplicantDocument {
  name: string;
  originalDocument: { _id: string; fileName: string; url: string };
  convertedDocuments?: unknown[];
}
