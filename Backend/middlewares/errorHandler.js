import ApiError from "../utils/ApiError.js";
import { logger } from "../utils/logger.js";
import { captureException } from "../utils/monitoring.js";

// Centralized Express error handler
export default function errorHandler(err, req, res, next) {
  // If response already sent, delegate to default handler
  if (res.headersSent) return next(err);

  let status = 500;
  let message = "Internal Server Error";
  let errors = [];

  // Known custom error
  if (err instanceof ApiError) {
    status = err.statusCode || 500;
    message = err.message || message;
    errors = Array.isArray(err.errors) ? err.errors : [];
  }
  // CORS errors
  else if (typeof err?.message === "string" && err.message.startsWith("CORS blocked for origin:")) {
    status = 403;
    message = "Origin not allowed by CORS policy";
    errors = [err.message];
  }
  // Mongoose validation error
  else if (err?.name === "ValidationError") {
    status = 400;
    message = "Validation failed";
    errors = Object.values(err.errors || {}).map((e) => e.message);
  }
  // Mongoose bad ObjectId / cast error
  else if (err?.name === "CastError") {
    status = 400;
    message = `Invalid ${err.path || "id"}`;
    errors = [message];
  }
  // Duplicate key error
  else if (err?.code === 11000) {
    status = 409;
    const fields = Object.keys(err.keyValue || {});
    message = `Duplicate value for field(s): ${fields.join(", ")}`;
    errors = [message];
  }
  // JWT errors
  else if (err?.name === "JsonWebTokenError") {
    status = 401;
    message = "Unauthorized: Invalid token";
  } else if (err?.name === "TokenExpiredError") {
    status = 401;
    message = "Unauthorized: Token expired";
  } else {
    message = err?.message || message;
    if (process.env.NODE_ENV === "development") {
      errors = [err?.stack || err?.message || "Unknown error"];
    }
  }

  const errorResponse = {
    success: false,
    statusCode: status,
    message,
    data: null,
    errors,
    requestId: req.requestId || null,
  };

  const logMeta = { requestId: req.requestId, status, message, path: req.originalUrl, method: req.method };
  if (status >= 500) {
    logger.error("request.error", { ...logMeta, errors, stack: err?.stack });
    captureException(err, logMeta);
  }
  else logger.warn("request.error", { ...logMeta, errors });

  return res.status(status).json(errorResponse);
}
