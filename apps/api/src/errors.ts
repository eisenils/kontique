/** Thrown by services and routes; the global handler turns it into `{ error: code }`. */
export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    code: string,
  ) {
    super(code);
    this.name = 'HttpError';
  }
}
