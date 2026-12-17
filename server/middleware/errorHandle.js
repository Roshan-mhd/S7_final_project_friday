const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const providedStatus = Number(err.statusCode || err.status);
  let statusCode =
    Number.isInteger(providedStatus) &&
    providedStatus >= 400 &&
    providedStatus <= 599
      ? providedStatus
      : 500;

  if (err.name === "ValidationError" || err.name === "CastError") {
    statusCode = 400;
  } else if (err.code === 11000) {
    statusCode = 409;
  }

  let message =
    statusCode >= 500 && process.env.NODE_ENV === "production"
      ? "Internal server error"
      : err.message || "Internal server error";

  if (err.code === "LIMIT_FILE_SIZE") {
    message = "File size exceeds the limit of 10 MB";
    statusCode = 400;
  }

  if (statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    statusCode,
    ...(process.env.NODE_ENV !== "production" && err.stack
      ? { stack: err.stack }
      : {}),
  });
};

export default errorHandler;
