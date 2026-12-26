import rateLimit from 'express-rate-limit';

/** Rate limiter for login, signup, and Google login endpoints. */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
});

/** Stricter rate limiter for password reset, 2FA, and OTP verification endpoints. */
export const otpAndResetRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many verification or password reset requests. Please try again later.',
  },
});
