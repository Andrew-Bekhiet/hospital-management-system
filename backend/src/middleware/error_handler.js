export class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export function errorHandler(error, req, res, _next) {
  if (error instanceof AppError) {
    const body = { message: error.message };
    if (error.details !== undefined) body.details = error.details;
    res.status(error.status).json(body);
    return;
  }

  if (error?.type === "entity.parse.failed") {
    res.status(400).json({ message: "Request body must be valid JSON." });
    return;
  }

  console.error(error);
  res.status(500).json({ message: "Internal server error." });
}
