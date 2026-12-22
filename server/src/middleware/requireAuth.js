const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// Lets a request through only with a valid "Authorization: Bearer <token>" header.
module.exports = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  try {
    if (scheme !== 'Bearer') throw new Error('No token');
    req.userId = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }).sub;
    next();
  } catch {
    next(new AppError('Please log in again', 401));
  }
};
