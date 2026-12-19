import crypto from 'crypto';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { signToken } from '../utils/jwt.js';
import { isSmtpConfigured, sendPasswordResetEmail } from '../utils/email.js';

// POST /api/auth/register (Student registration only — role cannot be elevated)
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, studentId, phone, department } = req.body;

  if (!name || !email || !password || !studentId) {
    throw new ApiError(400, 'Name, email, student ID, and password are required.');
  }

  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const normalizedStudentId = studentId.toUpperCase().trim();

  const existing = await User.findOne({
    $or: [{ email: normalizedEmail }, { studentId: normalizedStudentId }],
  });

  if (existing) {
    if (existing.email === normalizedEmail) {
      throw new ApiError(409, 'An account with this email already exists.');
    }
    throw new ApiError(409, 'This Student ID is already registered.');
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    studentId: normalizedStudentId,
    phone: phone || '',
    department: department || '',
    role: 'student',
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data: {
      token,
      user,
    },
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact the administrator.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user);

  res.json({
    success: true,
    message: 'Login successful.',
    data: {
      token,
      user: user.toJSON(),
    },
  });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user,
    },
  });
});

// PUT /api/auth/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, department, currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (department !== undefined) user.department = department;

  if (newPassword) {
    if (!currentPassword) {
      throw new ApiError(400, 'Current password is required to set a new password.');
    }
    const valid = await user.comparePassword(currentPassword);
    if (!valid) {
      throw new ApiError(400, 'Current password is incorrect.');
    }
    if (newPassword.length < 6) {
      throw new ApiError(400, 'New password must be at least 6 characters.');
    }
    user.password = newPassword;
  }

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: {
      user: user.toJSON(),
    },
  });
});

// POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new ApiError(400, 'Please provide your registered email address.');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });

  // Return uniform generic message to avoid account enumeration
  if (!user) {
    return res.json({
      success: true,
      message: 'If an account matches that email, password reset instructions have been processed.',
      smtpConfigured: isSmtpConfigured(),
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const clientBase = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
  const resetUrl = `${clientBase}/reset-password?token=${rawToken}`;

  const mailResult = await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
  });

  const payload = {
    success: true,
    message: mailResult.delivered
      ? 'Password reset link has been sent to your email.'
      : 'Password reset token generated. SMTP is not configured in this environment, so use the reset token below or configure SMTP_* variables.',
    smtpConfigured: mailResult.delivered,
  };

  // In non-production when SMTP is not configured, return the one-time token for local testing
  if (!mailResult.delivered && process.env.NODE_ENV !== 'production') {
    payload.devResetToken = rawToken;
  }

  res.json(payload);
});

// POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) {
    throw new ApiError(400, 'Reset token and new password are required.');
  }
  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters.');
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+password');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token.');
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Password has been reset successfully. You can now log in.',
  });
});
