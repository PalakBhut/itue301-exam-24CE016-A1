/**
 * 404 fallback middleware for unmatched routes.
 */
function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

/**
 * Global error-handling middleware.
 * Maps Mongoose and JWT errors cleanly without exposing stack traces or raw DB errors.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: messages.join('; ') || 'Validation failed',
    });
  }

  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyPattern || {});
    let message = 'Duplicate record already exists';
    if (duplicateFields.includes('email')) {
      message = 'An account with this email already exists';
    } else if (duplicateFields.includes('doctorId')) {
      message = 'Selected time slot is already booked for this doctor';
    } else if (duplicateFields.includes('appointmentNo')) {
      message = 'Appointment number conflict, please retry';
    }
    return res.status(409).json({
      success: false,
      message,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier format',
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
    });
  }

  const statusCode = err.statusCode || 500;
  const message = statusCode >= 500 ? 'Internal server error' : err.message || 'Request failed';

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
