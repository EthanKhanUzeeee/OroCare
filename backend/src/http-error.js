// An error whose message is safe to show to the person. Anything else becomes a plain 500.
export class HttpError extends Error {
    constructor(status, message, extra = {}) {
        super(message);
        this.status = status;
        this.body = { error: message, ...extra };
    }
}
