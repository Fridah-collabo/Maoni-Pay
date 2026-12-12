import rateLimit from 'express-rate-limit';

const base = { standardHeaders: true, legacyHeaders: false };

export const authLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, limit: 20, message: { error: 'Too many attempts. Try again in 15 minutes.' } });
export const submitLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 20, message: { error: 'Too many submissions. Slow down.' } });
export const withdrawLimiter = rateLimit({ ...base, windowMs: 60 * 60_000, limit: 10, message: { error: 'Too many withdrawal requests. Try again later.' } });
export const globalLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 300 });
