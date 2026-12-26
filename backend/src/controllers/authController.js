// Login logic: register, log in, and check who is logged in
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { findByEmail, createUser } = require('../models/authModel');

const SECRET = process.env.JWT_SECRET || 'change-this-secret-before-deploying';
const validEmail = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

// Returns the logged-in user's email from "Authorization: Bearer <token>", or '' if none
const emailFromToken = (req) => {
  const token = (req.get('authorization') || '').replace('Bearer ', '');
  try { return jwt.verify(token, SECRET).email; } catch { return ''; }
};

const register = (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = req.body.password;
  if (name.length < 2) return res.status(400).json({ success: false, message: 'Enter your full name.' });
  if (!validEmail(email)) return res.status(400).json({ success: false, message: 'Enter a valid email.' });
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
  }
  if (findByEmail(email)) {
    return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
  }
  createUser({ name, email, passwordHash: bcrypt.hashSync(password, 10) });
  res.status(201).json({ success: true, message: 'Account created successfully! Redirecting to login...' });
};

const login = (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = findByEmail(email);
  if (!user || !bcrypt.compareSync(String(req.body.password || ''), user.passwordHash)) {
    return res.status(401).json({ success: false, message: 'Wrong email or password.' });
  }
  const token = jwt.sign({ id: user.id, email: user.email }, SECRET, { expiresIn: '2h' });
  res.json({ success: true, token, user: publicUser(user) });
};

const me = (req, res) => {
  const user = findByEmail(emailFromToken(req));
  if (!user) return res.status(401).json({ success: false, message: 'Please log in.' });
  res.json({ success: true, user: publicUser(user) });
};

module.exports = { register, login, me, emailFromToken };