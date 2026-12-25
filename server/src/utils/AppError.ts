/** Throw this anywhere in a request to send `{ message, code }` with the given status. */
export class AppError extends Error {
  constructor(
    public readonly status: 400 | 401 | 403 | 404 | 409 | 501 | 503,
    message: string,
    public readonly code: string,
  ) {
    super(message);
  }
}
