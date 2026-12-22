const AppError = require('../utils/AppError');

// Reject malformed ids before they reach the database.
module.exports = (req, res, next) => {
  if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
    return next(new AppError('Invalid id format', 400));
  }
  next();
};
