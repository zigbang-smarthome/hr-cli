export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export class ApiError extends Error {
  constructor(public status: number, public path: string, message: string) {
    super(`[${status}] ${path}: ${message}`);
    this.name = "ApiError";
  }
}

export function handleError(err: unknown): never {
  if (err instanceof AuthError) {
    console.error(`\x1b[31m✗ ${err.message}\x1b[0m`);
    process.exit(2);
  }
  if (err instanceof ApiError) {
    console.error(`\x1b[31m✗ ${err.message}\x1b[0m`);
    process.exit(3);
  }
  console.error(`\x1b[31m✗ ${(err as Error)?.message ?? err}\x1b[0m`);
  process.exit(1);
}
