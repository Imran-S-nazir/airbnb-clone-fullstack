const User = require('../models/User');
const generateToken = require('../utils/generateToken');

const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

const register = async (req, res) => {
  const { name, email, password, role } = req.body || {};

  if (!isNonEmptyString(name) || !isNonEmptyString(email) || !isNonEmptyString(password)) {
    return res.status(400).json({ message: 'Name, email and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  if (role !== undefined && !['guest', 'host'].includes(role)) {
    return res.status(400).json({ message: 'Role must be guest or host' });
  }

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    return res.status(400).json({ message: 'Email is already registered' });
  }

  const user = await User.create({ name, email, password, role });
  res.status(201).json({ token: generateToken(user), user: formatUser(user) });
};

const login = async (req, res) => {
  const { email, password } = req.body || {};

  if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  res.json({ token: generateToken(user), user: formatUser(user) });
};

module.exports = { register, login };