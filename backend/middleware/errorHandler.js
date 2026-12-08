const errorHandler = (err, req, res, next) => {
  // Mongoose schema validation error -> 400 with list of messages
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: errors.join('; '),
      errors,
    });
  }

  // MongoDB duplicate key error (e.g., email already registered) -> 409
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value: ${field} is already registered.`,
    });
  }

  // Mongoose invalid ObjectId cast error -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: "${err.value}" is not a valid identifier.`,
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500 ? 'An unexpected server error occurred.' : err.message;

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorHandler;
