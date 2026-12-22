const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Accept strings only, so objects such as { "$ne": null } never reach a query.
const text = (value) => (typeof value === 'string' ? value : '');
const publicUser = (user) => ({ id: user._id, name: user.name, email: user.email });
const session = (user) => ({
  user: publicUser(user),
  token: jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '1d' }),
});

exports.register = asyncHandler(async (req, res) => {
  const password = text(req.body?.password);
  // bcrypt ignores everything after 72 bytes.
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new AppError('Password must be 8 to 72 characters', 400);
  }
  try {
    const user = await User.create({
      name: text(req.body.name),
      email: text(req.body.email),
      passwordHash: await bcrypt.hash(password, 12),
    });
    res.status(201).json({ data: session(user) });
  } catch (error) {
    if (error.code === 11000) throw new AppError('An account with this email already exists', 409);
    throw error;
  }
});

exports.login = asyncHandler(async (req, res) => {
  const email = text(req.body?.email).trim().toLowerCase();
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(text(req.body?.password), user.passwordHash));
  if (!ok) throw new AppError('Wrong email or password', 401);
  res.json({ data: session(user) });
});

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new AppError('Please log in again', 401);
  res.json({ data: publicUser(user) });
});
