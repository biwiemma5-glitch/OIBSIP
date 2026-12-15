const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendMail } = require('../utils/mailer');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isText = v => typeof v === 'string' && v.trim() !== '';
const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');
const newToken = () => crypto.randomBytes(32).toString('hex');   // sent by email; only its hash is stored
const signToken = u => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
const publicUser = u => ({ id: u._id, name: u.name, email: u.email, role: u.role });
const passwordError = p =>
  typeof p !== 'string' || p.length < 8 || !/\d/.test(p)
    ? 'Password must be at least 8 characters and include a number.' : null;

// Register (always creates a normal user; admins are created by the seed script only)
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!isText(name)) return res.status(400).json({ message: 'Name is required.' });
    if (!isText(email) || !EMAIL_RE.test(email.trim())) return res.status(400).json({ message: 'Enter a valid email address.' });
    const pwError = passwordError(password);
    if (pwError) return res.status(400).json({ message: pwError });

    const lower = email.trim().toLowerCase();
    if (await User.findOne({ email: lower })) return res.status(409).json({ message: 'An account with this email already exists.' });

    const token = newToken();
    const user = await User.create({
      name: name.trim(), email: lower, passwordHash: await bcrypt.hash(password, 10),
      verifyTokenHash: sha256(token), verifyTokenExpires: Date.now() + 24 * 3600 * 1000,
    });
    await sendMail({
      to: user.email, subject: 'Verify your email',
      text: `Hi ${user.name},\n\nConfirm your email to activate your account:\n${process.env.CLIENT_URL}/verify-email/${token}\n\nThis link expires in 24 hours.`,
    });
    res.status(201).json({ message: 'Account created. Check your email to verify your address.' });
  } catch (err) { next(err); }
});

router.post('/verify-email', async (req, res, next) => {
  try {
    const { token } = req.body;
    const user = isText(token) && await User.findOne({ verifyTokenHash: sha256(token), verifyTokenExpires: { $gt: Date.now() } });
    if (!user) return res.status(400).json({ message: 'This verification link is invalid or has expired.' });
    user.isVerified = true;
    user.verifyTokenHash = undefined;
    user.verifyTokenExpires = undefined;
    await user.save();
    res.json({ message: 'Email verified. You can log in now.' });
  } catch (err) { next(err); }
});

// Login: users and admins use separate endpoints, so an admin cannot be reached from the user flow
const loginFor = role => async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!isText(email) || !isText(password)) return res.status(400).json({ message: 'Email and password are required.' });
    const user = await User.findOne({ email: email.trim().toLowerCase(), role });
    const ok = user && await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid email or password.' });   // never say which one is wrong
    if (!user.isVerified) return res.status(403).json({ message: 'Please verify your email before logging in.' });
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) { next(err); }
};
router.post('/login', loginFor('user'));
router.post('/admin/login', loginFor('admin'));

router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = isText(email) && await User.findOne({ email: email.trim().toLowerCase(), role: 'user' });
    if (user) {
      const token = newToken();
      user.resetTokenHash = sha256(token);
      user.resetTokenExpires = Date.now() + 3600 * 1000;
      await user.save();
      await sendMail({
        to: user.email, subject: 'Reset your password',
        text: `Hi ${user.name},\n\nReset your password here:\n${process.env.CLIENT_URL}/reset-password/${token}\n\nThis link expires in 1 hour. If you did not ask for it, ignore this email.`,
      });
    }
    res.json({ message: 'If that email is registered, a reset link has been sent.' });   // same answer either way
  } catch (err) { next(err); }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const pwError = passwordError(password);
    if (pwError) return res.status(400).json({ message: pwError });
    const user = isText(token) && await User.findOne({ resetTokenHash: sha256(token), resetTokenExpires: { $gt: Date.now() } });
    if (!user) return res.status(400).json({ message: 'This reset link is invalid or has expired.' });
    user.passwordHash = await bcrypt.hash(password, 10);
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    await user.save();
    res.json({ message: 'Password updated. You can log in now.' });
  } catch (err) { next(err); }
});

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

module.exports = router;
