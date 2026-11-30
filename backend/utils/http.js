/**
 * Send an error response that hides internal details in production
 * @param {Response} res - Express response object
 * @param {number} status - HTTP status code
 * @param {string} publicMessage - Message to send to client
 * @param {Error} err - Internal error object (logged server-side)
 */
function sendError(res, status, publicMessage, err) {
  // Always log the full error server-side
  if (err) {
    console.error(`[${status}] ${publicMessage}:`, {
      message: err.message,
      code: err.code,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  } else {
    console.error(`[${status}] ${publicMessage}`);
  }

  // Build response object
  const response = {
    success: false,
    message: publicMessage
  };

  // Only include error details in development
  if (process.env.NODE_ENV === 'development' && err) {
    response.error = {
      message: err.message,
      code: err.code,
      stack: err.stack
    };
  }

  return res.status(status).json(response);
}

/**
 * Send validation error response
 * @param {Response} res - Express response object
 * @param {string[]} errors - Array of validation error messages
 */
function sendValidationError(res, errors) {
  return res.status(400).json({
    success: false,
    message: 'Validation failed',
    errors: Array.isArray(errors) ? errors : [errors]
  });
}

/**
 * Handle database constraint violation errors securely
 * @param {Error} err - Database error
 * @returns {Object} - { status: number, message: string }
 */
function handleDatabaseError(err) {
  // Handle unique constraint violations
  if (err.name === 'SequelizeUniqueConstraintError') {
    return {
      status: 409,
      message: 'This resource already exists. Please use a different value.'
    };
  }

  // Handle foreign key violations
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return {
      status: 400,
      message: 'Invalid reference. Please check the provided IDs.'
    };
  }

  // Handle validation errors
  if (err.name === 'SequelizeValidationError') {
    return {
      status: 400,
      message: 'Invalid data provided.'
    };
  }

  // Handle general database errors
  if (err.name && err.name.includes('Sequelize')) {
    return {
      status: 500,
      message: 'Database operation failed. Please try again later.'
    };
  }

  // Default error
  return {
    status: 500,
    message: 'An error occurred. Please try again later.'
  };
}

module.exports = {
  sendError,
  sendValidationError,
  handleDatabaseError
};
