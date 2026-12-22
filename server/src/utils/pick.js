// Copy only whitelisted keys from the request body.
// This stops clients from setting fields such as _id, createdAt or resolvedAt.
module.exports = function pick(source, keys) {
  const result = {};
  if (!source || typeof source !== 'object') return result;
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(source, key)) result[key] = source[key];
  }
  return result;
};
