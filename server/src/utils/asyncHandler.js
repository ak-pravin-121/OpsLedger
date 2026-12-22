// Express 4 does not catch rejected promises, so wrap async handlers
// and forward any error to the error-handling middleware.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
