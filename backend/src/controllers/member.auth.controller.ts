import { Request, Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Member from '../models/Member.model';
import Payment from '../models/Payment.model';
import Plan from '../models/Plan.model';
import CheckIn from '../models/CheckIn.model';
import Notification from '../models/Notification.model';
import { MemberAuthRequest } from '../middlewares/member.auth.middleware';
import { getIO } from '../services/socket';
import { sendPasswordResetLink } from '../utils/email';

const notifyMemberPasswordChanged = async (memberId: string) => {
  try {
    const notification = await Notification.create({
      userId: memberId,
      title: 'Password Changed',
      message: 'Your account password was changed successfully.',
      type: 'system',
      route: '/notifications',
    });
    getIO().to(memberId.toString()).emit('new_notification', notification);
  } catch (err) {
    console.error('Failed to dispatch password changed notification:', err);
  }
};

const isSafeResetOrigin = (candidate?: string): string | null => {
  if (!candidate || typeof candidate !== 'string') return null;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    const configuredUrl = process.env.USER_APP_URL;
    const configuredHost = configuredUrl ? new URL(configuredUrl).hostname.toLowerCase() : null;
    const isLocalOrPrivate =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      /^192\.168\.\d+\.\d+$/.test(host) ||
      /^10\.\d+\.\d+\.\d+$/.test(host);
    if (isLocalOrPrivate || (configuredHost && host === configuredHost)) {
      return parsed.origin;
    }
    return null;
  } catch {
    return null;
  }
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const generateToken = (id: string) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'super_secret_fallback', {
    expiresIn: '30d',
  });
};

// @desc    Member Login
// @route   POST /api/member-app/login
// @access  Public
export const login = async (req: Request, res: Response) => {
  try {
    const { loginId, password } = req.body; // loginId can be email or phone
    
    // Find member by email or phone
    const member = await Member.findOne({ 
      $or: [{ email: loginId }, { phone: loginId }] 
    }).populate('gymId');

    if (!member) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (member.status === 'Suspended') {
      return res.status(403).json({
        message: 'Your gym membership account has been suspended. Please contact your gym.',
        isSuspended: true,
      });
    }

    if (!member.password) {
       return res.status(401).json({ message: 'Password not set for this account. Contact your Gym Owner.' });
    }

    const isMatch = await bcrypt.compare(password, member.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({
      _id: member._id,
      name: member.name,
      email: member.email,
      phone: member.phone,
      isFirstLogin: member.isFirstLogin,
      gym: member.gymId,
      token: generateToken(member._id.toString()),
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Change Password (Forced on first login or manual)
// @route   POST /api/member-app/change-password
// @access  Private
export const changePassword = async (req: MemberAuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const memberId = req.member._id;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const member = await Member.findById(memberId);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    if (!member.isFirstLogin) {
      if (!currentPassword) {
        return res.status(400).json({ message: 'Current password is required' });
      }
      if (!member.password) {
        return res.status(400).json({ message: 'No password is set for this account. Please log out and use Forgot Password.' });
      }
      const isMatch = await bcrypt.compare(currentPassword, member.password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid current password' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    member.password = hashedPassword;
    member.isFirstLogin = false;
    await member.save();

    await notifyMemberPasswordChanged(member._id.toString());

    res.json({ message: 'Password updated successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Member Profile
// @route   GET /api/member-app/profile
// @access  Private
export const getProfile = async (req: MemberAuthRequest, res: Response) => {
  try {
    const member = await Member.findById(req.member._id).select('-password').populate('gymId').populate('trainerId');
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }
    res.json(member);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Member Attendance
// @route   GET /api/member-app/attendance
// @access  Private
export const getAttendance = async (req: MemberAuthRequest, res: Response) => {
  try {
    const checkIns = await CheckIn.find({ personId: req.member._id }).sort({ checkInTime: -1 });
    res.json(checkIns);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Available Plans for Gym
// @route   GET /api/member-app/plans
// @access  Private
export const getPlans = async (req: MemberAuthRequest, res: Response) => {
  try {
    const gymId = req.member.gymId;
    const plans = await Plan.find({ gymId });
    res.json(plans);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Purchase / Renew Plan (Mock Payment)
// @route   POST /api/member-app/purchase-plan
// @access  Private
export const purchasePlan = async (req: MemberAuthRequest, res: Response) => {
  try {
    const { planId } = req.body;
    const plan = await Plan.findOne({ _id: planId, gymId: req.member.gymId });

    if (!plan) {
      return res.status(404).json({ message: 'Plan not found' });
    }

    // Calculate new expiry date based on plan duration
    // Parse duration like "1 Month", "6 Months", "1 Year", "Quarterly"
    let durationMonths = 1;
    const durStr = plan.duration.toLowerCase().trim();
    if (durStr.includes('year')) {
      durationMonths = (parseInt(durStr) || 1) * 12;
    } else if (durStr.includes('month')) {
      durationMonths = parseInt(durStr) || 1;
    } else if (durStr.includes('quarter')) {
      durationMonths = 3;
    } else {
      durationMonths = parseInt(durStr) || 1; // Fallback
    }

    const member = await Member.findById(req.member._id);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    let baseDate = new Date();
    // If the member's current expiry date is in the future, add the new duration to it.
    if (member.expiryDate && member.expiryDate > new Date()) {
      baseDate = new Date(member.expiryDate);
    }
    baseDate.setMonth(baseDate.getMonth() + durationMonths);

    member.membershipPlan = plan.name;
    member.status = 'Active';
    member.expiryDate = baseDate;
    await member.save();

    // Create Payment Record
    const payment = await Payment.create({
      gymId: member.gymId,
      memberId: member._id,
      amount: plan.discountPrice && plan.discountPrice > 0 ? plan.discountPrice : plan.price,
      currency: plan.currencySymbol || '₹',
      paymentMethod: 'Card',
      status: 'Completed',
      description: `Purchased ${plan.name} plan`,
    });

    const updatedMember = await Member.findById(member._id).select('-password');

    // Emit real-time events to the Gym Owner
    try {
      const io = getIO();
      // Emitting to the room named after the gymId
      io.to(member.gymId.toString()).emit('member_updated', updatedMember);
      io.to(member.gymId.toString()).emit('new_payment', payment);
    } catch (socketErr) {
      console.error('Socket error on purchasePlan:', socketErr);
    }

    res.json({ message: 'Plan purchased successfully', member: updatedMember });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Forgot Password - Send Reset Link
// @route   POST /api/member-app/forgot-password
// @access  Public
export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email, resetBaseUrl } = req.body;
    const trimmedEmail = typeof email === 'string' ? email.trim() : '';

    if (!trimmedEmail) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const member = await Member.findOne({ email: trimmedEmail });
    if (!member) {
      // Return 200 to prevent email enumeration attacks
      return res.json({ message: 'If an account with that email exists, a password reset link has been sent.' });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    member.resetPasswordToken = hashedToken;
    member.resetPasswordOtp = undefined as any;
    member.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await member.save();

    const safeOrigin = isSafeResetOrigin(resetBaseUrl) || isSafeResetOrigin(process.env.USER_APP_URL);
    const query = `token=${encodeURIComponent(rawToken)}&email=${encodeURIComponent(member.email)}`;
    const resetUrl = safeOrigin
      ? `${safeOrigin}/#/reset-password?${query}`
      : `${req.protocol}://${req.get('host')}/api/member-app/reset-password-page?${query}`;

    await sendPasswordResetLink(member.email, resetUrl);

    res.json({ message: 'If an account with that email exists, a password reset link has been sent.' });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error sending password reset link' });
  }
};

// @desc    Reset Password using Email Link Token (or legacy OTP)
// @route   POST /api/member-app/reset-password
// @access  Public
export const verifyOtpAndResetPassword = async (req: Request, res: Response) => {
  try {
    const { token, email, otp, newPassword } = req.body;

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    let member = null;
    if (token && typeof token === 'string') {
      const hashedToken = crypto.createHash('sha256').update(token.trim()).digest('hex');
      member = await Member.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: new Date() },
      });
    } else if (email && otp) {
      member = await Member.findOne({
        email: String(email).trim(),
        resetPasswordOtp: String(otp).trim(),
        resetPasswordExpires: { $gt: new Date() },
      });
    } else {
      return res.status(400).json({ message: 'Reset token and new password are required' });
    }

    if (!member) {
      return res.status(400).json({ message: 'Invalid or expired reset link' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    member.password = hashedPassword;
    member.isFirstLogin = false;
    member.resetPasswordToken = undefined as any;
    member.resetPasswordOtp = undefined as any;
    member.resetPasswordExpires = undefined as any;
    await member.save();

    await notifyMemberPasswordChanged(member._id.toString());

    res.json({ message: 'Password has been reset successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error resetting password' });
  }
};

// @desc    Fallback HTML Reset Password Page for mobile email link clicks
// @route   GET /api/member-app/reset-password-page
// @access  Public
export const renderResetPasswordPage = async (req: Request, res: Response) => {
  const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  const email = typeof req.query.email === 'string' ? req.query.email.trim() : '';
  const appDeepLink = `cyberlim://app/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Password</title>
  <style>
    body { margin: 0; font-family: Arial, sans-serif; background: #0f172a; color: #f8fafc; display: flex; min-height: 100vh; align-items: center; justify-content: center; padding: 16px; }
    .card { width: 100%; max-width: 400px; background: #1e293b; border-radius: 16px; padding: 28px; box-shadow: 0 20px 40px rgba(0,0,0,0.4); }
    h1 { margin: 0 0 8px; font-size: 22px; }
    p { margin: 0 0 20px; color: #94a3b8; font-size: 14px; }
    label { display: block; font-size: 13px; margin-bottom: 6px; color: #cbd5e1; }
    input { width: 100%; box-sizing: border-box; padding: 12px; border-radius: 10px; border: 1px solid #334155; background: #0f172a; color: #fff; margin-bottom: 14px; font-size: 15px; }
    button, .app-btn { width: 100%; display: block; box-sizing: border-box; text-align: center; text-decoration: none; padding: 13px; border-radius: 10px; border: 0; background: #6C5CE7; color: #fff; font-weight: bold; font-size: 15px; cursor: pointer; }
    .app-btn { background: #334155; margin-bottom: 16px; font-size: 14px; }
    .msg { margin-top: 14px; font-size: 14px; text-align: center; }
    .err { color: #f87171; }
    .ok { color: #4ade80; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Set New Password</h1>
    <p>${email ? `Account: ${escapeHtml(email)}` : 'Enter and confirm your new password below.'}</p>
    ${token ? `<a class="app-btn" href="${escapeHtml(appDeepLink)}">Open in Mobile App</a>
    <form id="resetForm">
      <label for="np">New Password</label>
      <input id="np" type="password" minlength="6" required />
      <label for="cp">Confirm Password</label>
      <input id="cp" type="password" minlength="6" required />
      <button type="submit">Save New Password</button>
    </form>
    <div id="status" class="msg"></div>` : `<div class="msg err">Invalid or missing reset token.</div>`}
  </div>
  <script>
    const form = document.getElementById('resetForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const np = document.getElementById('np').value;
        const cp = document.getElementById('cp').value;
        const status = document.getElementById('status');
        status.className = 'msg';
        if (np.length < 6) { status.className = 'msg err'; status.textContent = 'Password must be at least 6 characters.'; return; }
        if (np !== cp) { status.className = 'msg err'; status.textContent = 'Passwords do not match.'; return; }
        try {
          const res = await fetch('/api/member-app/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: ${JSON.stringify(token)}, newPassword: np })
          });
          const data = await res.json();
          if (!res.ok) { status.className = 'msg err'; status.textContent = data.message || 'Reset failed'; return; }
          status.className = 'msg ok';
          status.textContent = 'Password updated successfully! You can now return to the app and log in.';
          form.reset();
        } catch (err) {
          status.className = 'msg err';
          status.textContent = 'Network error resetting password.';
        }
      });
    }
  </script>
</body>
</html>`);
};
