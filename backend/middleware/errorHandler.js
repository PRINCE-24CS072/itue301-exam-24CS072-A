module.exports = function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((entry) => entry.message);
    return res.status(400).json({ success: false, message: messages.join('; ') });
  }
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'value';
    return res.status(409).json({ success: false, message: `${field} already exists.` });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier or value.' });
  }

  console.error('[ERROR]', error);
  return res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : 'An unexpected server error occurred.',
  });
};
