import express from 'express';
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { prisma } from '../prisma/db.js';
import { authenticateToken } from '../middleware/auth.js';
import { sendOtpEmail } from '../utils/mailer.js';

const router = express.Router();

const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  };
};

// Rate limiters for sensitive auth endpoints
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' }
});

const pinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many PIN verification attempts. Please try again in 15 minutes.' }
});

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  try {
    const { email, password, name, pin } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    if (!pin || !/^\d{4}$/.test(pin)) {
      // PIN is optional now that Email OTP is used for recovery
    }

    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const hashedPin = pin && /^\d{4}$/.test(pin) ? await bcrypt.hash(pin, 10) : null;

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        name: name ? name.trim() : null,
        pin: hashedPin
      }
    });

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie('bb_token', token, getCookieOptions());

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        salary: user.salary,
        onboardingComplete: user.onboardingComplete
      }
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: error.message || 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(404).json({ error: 'User does not exist' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Incorrect password' });
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie('bb_token', token, getCookieOptions());

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        salary: user.salary,
        onboardingComplete: user.onboardingComplete
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message || 'Server error' });
  }
});

// POST /api/auth/logout — clears HttpOnly auth cookie
router.post('/logout', (req, res) => {
  const { maxAge, ...clearCookieOptions } = getCookieOptions();
  res.clearCookie('bb_token', clearCookieOptions);
  res.json({ message: 'Logged out successfully' });
});

// GET /api/auth/me — get current authenticated user profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        salary: true,
        onboardingComplete: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Fetch profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/auth/profile — update profile fields (name, salary, onboardingComplete, pin)
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { name, salary, onboardingComplete, pin, currentPassword } = req.body;
    const data = {};

    if (name !== undefined) data.name = name ? String(name).trim() : null;
    if (salary !== undefined && salary !== '' && !Number.isNaN(parseFloat(salary))) {
      data.salary = parseFloat(salary);
    }
    if (onboardingComplete !== undefined) {
      data.onboardingComplete = Boolean(onboardingComplete);
    }

    if (pin !== undefined && pin !== '') {
      if (!/^\d{4}$/.test(pin)) {
        return res.status(400).json({ error: 'Recovery PIN must be exactly 4 digits' });
      }
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required to update your PIN' });
      }
      const existingUser = await prisma.user.findUnique({ where: { id: req.user.userId } });
      if (!existingUser) {
        return res.status(404).json({ error: 'User not found' });
      }
      const validPassword = await bcrypt.compare(currentPassword, existingUser.password);
      if (!validPassword) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }
      data.pin = await bcrypt.hash(pin, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.userId },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        salary: true,
        onboardingComplete: true
      }
    });

    res.json(updatedUser);
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/verify-user
router.post('/verify-user', async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);
    if (!normalizedEmail) return res.status(400).json({ error: 'Email is required' });

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(404).json({ error: 'User does not exist' });
    }

    res.json({ message: 'User found' });
  } catch (error) {
    console.error('Verify user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/verify-pin
router.post('/verify-pin', pinLimiter, async (req, res) => {
  try {
    const { pin } = req.body;
    const normalizedEmail = normalizeEmail(req.body.email);
    if (!normalizedEmail || !pin) {
      return res.status(400).json({ error: 'Email and PIN are required' });
    }

    if (!/^\d{4}$/.test(pin)) {
      return res.status(400).json({ error: 'PIN must be exactly 4 digits' });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(404).json({ error: 'User does not exist' });
    }

    if (!user.pin) {
      return res.status(400).json({ error: 'No PIN set for this account' });
    }

    const isValidPin = await bcrypt.compare(pin, user.pin);
    if (!isValidPin) {
      return res.status(401).json({ error: 'Incorrect PIN' });
    }

    res.json({ message: 'PIN verified' });
  } catch (error) {
    console.error('Verify PIN error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/reset-password-pin
router.post('/reset-password-pin', pinLimiter, async (req, res) => {
  try {
    const { pin, newPassword } = req.body;
    const normalizedEmail = normalizeEmail(req.body.email);

    if (!normalizedEmail || !pin || !newPassword) {
      return res.status(400).json({ error: 'Email, PIN, and new password are required' });
    }

    if (!/^\d{4}$/.test(pin)) {
      return res.status(400).json({ error: 'PIN must be exactly 4 digits' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(404).json({ error: 'User does not exist' });
    }

    if (!user.pin) {
      return res.status(400).json({ error: 'No PIN set for this account' });
    }

    const isValidPin = await bcrypt.compare(pin, user.pin);
    if (!isValidPin) {
      return res.status(401).json({ error: 'Incorrect PIN' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { email: normalizedEmail },
      data: { password: hashedPassword }
    });

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/send-email-otp
// Sends a 6-digit OTP to the user's registered email as a backup if they forgot their PIN
router.post('/send-email-otp', pinLimiter, async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);
    if (!normalizedEmail) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(404).json({ error: 'User does not exist' });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const hashedOtp = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.user.update({
      where: { email: normalizedEmail },
      data: {
        resetPasswordToken: hashedOtp,
        resetPasswordExpires: expiresAt
      }
    });

    const { previewUrl } = await sendOtpEmail(user.email, otp, user.name);

    res.json({
      message: '6-digit OTP sent to your email',
      ...(previewUrl ? { previewUrl } : {})
    });
  } catch (error) {
    console.error('Send email OTP error:', error);
    res.status(500).json({ error: 'Failed to send OTP email. Check email configuration.' });
  }
});

// POST /api/auth/verify-email-otp
router.post('/verify-email-otp', pinLimiter, async (req, res) => {
  try {
    const { otp } = req.body;
    const normalizedEmail = normalizeEmail(req.body.email);

    if (!normalizedEmail || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ error: 'OTP must be exactly 6 digits' });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user || !user.resetPasswordToken || !user.resetPasswordExpires) {
      return res.status(400).json({ error: 'No active OTP found. Please request a new one.' });
    }

    if (new Date() > new Date(user.resetPasswordExpires)) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    const isValidOtp = await bcrypt.compare(otp, user.resetPasswordToken);
    if (!isValidOtp) {
      return res.status(401).json({ error: 'Incorrect OTP' });
    }

    res.json({ message: 'OTP verified' });
  } catch (error) {
    console.error('Verify email OTP error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/reset-password-otp
router.post('/reset-password-otp', pinLimiter, async (req, res) => {
  try {
    const { otp, newPassword, newPin } = req.body;
    const normalizedEmail = normalizeEmail(req.body.email);

    if (!normalizedEmail || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, OTP, and new password are required' });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ error: 'OTP must be exactly 6 digits' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    if (newPin !== undefined && newPin !== '' && !/^\d{4}$/.test(newPin)) {
      return res.status(400).json({ error: 'New PIN must be exactly 4 digits' });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user || !user.resetPasswordToken || !user.resetPasswordExpires) {
      return res.status(400).json({ error: 'No active OTP found. Please request a new one.' });
    }

    if (new Date() > new Date(user.resetPasswordExpires)) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    const isValidOtp = await bcrypt.compare(otp, user.resetPasswordToken);
    if (!isValidOtp) {
      return res.status(401).json({ error: 'Incorrect OTP' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const updateData = {
      password: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpires: null
    };

    if (newPin && /^\d{4}$/.test(newPin)) {
      updateData.pin = await bcrypt.hash(newPin, 10);
    }

    await prisma.user.update({
      where: { email: normalizedEmail },
      data: updateData
    });

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password OTP error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/auth/delete-account
router.delete('/delete-account', authenticateToken, async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ error: 'Password is required to delete your account' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Incorrect password' });
    }

    await prisma.user.delete({ where: { id: user.id } });
    const { maxAge, ...clearCookieOptions } = getCookieOptions();
    res.clearCookie('bb_token', clearCookieOptions);

    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
