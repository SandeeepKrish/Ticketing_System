const rateLimit = require('express-rate-limit');

const BASE = {
  standardHeaders: true,
  legacyHeaders: false,
};

const userKey = (req) => (req.user?._id ? `user:${req.user._id}` : `ip:${req.ip}`);

const makeLimiter = ({ windowMs, max, message, skipSuccessfulRequests = false, keyGenerator }) =>
  rateLimit({
    ...BASE,
    windowMs,
    max,
    skipSuccessfulRequests,
    ...(keyGenerator ? { keyGenerator } : {}),
    message: { message },
    handler: (req, res, next, options) => {
      res.status(options.statusCode).json({ message: options.message.message });
    },
  });

// Short spike shield: absorbs 10 simultaneous users smoothly while rejecting 100-req floods cleanly.
const burstLimiter = makeLimiter({
  windowMs: 10 * 1000,
  max: 50,
  message: 'Server is busy right now. Please wait a few seconds and try again.',
});

// General API limit: generous for 25-40 office users sharing one public IP (incl. 60s notification polling).
const apiLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 1500,
  message: 'Too many requests right now. Please wait a moment and try again.',
});

// Login burst shield: protects bcrypt CPU from sudden login floods while letting 10+ concurrent logins through.
const loginBurstLimiter = makeLimiter({
  windowMs: 10 * 1000,
  max: 15,
  message: 'Too many login requests right now. Please wait a few seconds and try again.',
});

// Login brute-force shield: only counts FAILED logins so valid morning logins never lock out the office.
const loginLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  skipSuccessfulRequests: true,
  message: 'Too many failed login attempts. Please wait a few minutes and try again.',
});

// Per-user password change limit (keyed by user ID so coworkers behind the same IP are unaffected).
const changePasswordLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyGenerator: userKey,
  message: 'Too many password change attempts. Please wait a few minutes and try again.',
});

// Per-user ticket creation/upload limit (rejects floods before Multer writes files to disk).
const createTicketLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyGenerator: userKey,
  message: 'You have created too many tickets recently. Please wait a moment and try again.',
});

// Per-user comment limit.
const commentLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  keyGenerator: userKey,
  message: 'Too many comments posted in a short time. Please wait a moment and try again.',
});

// Per-user UTKPL Bot limit (protects OpenAI usage and prevents spam).
const chatLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  keyGenerator: userKey,
  message: 'UTKPL Bot needs a short breather! Please wait a few minutes and try again.',
});

module.exports = {
  burstLimiter,
  apiLimiter,
  loginBurstLimiter,
  loginLimiter,
  changePasswordLimiter,
  createTicketLimiter,
  commentLimiter,
  chatLimiter,
};
