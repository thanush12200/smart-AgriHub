// A refusal with the number that a server would send, so that the pages treat both the same way.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
