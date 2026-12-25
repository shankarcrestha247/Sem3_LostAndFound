// An error that carries the HTTP status to send back
class HttpError extends Error {
    constructor(statusCode, message, errors) {
        super(message);
        this.statusCode = statusCode;
        this.errors = errors;
    }
}

// Sends the right response for an error. Unknown errors become a generic 500.
const sendError = (res, error, fallbackMessage) => {
    if (error instanceof HttpError) {
        const body = { success: false, message: error.message };
        if (error.errors) body.errors = error.errors;
        return res.status(error.statusCode).json(body);
    }
    console.error(`${fallbackMessage}:`, error);
    return res.status(500).json({ success: false, message: fallbackMessage });
};

module.exports = { HttpError, sendError };
