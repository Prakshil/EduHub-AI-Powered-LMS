const buckets = new Map();

const getClientIp = (req) => {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.trim()) return xf.split(',')[0].trim();
  return req.ip || req.socket?.remoteAddress || 'unknown';
};

export const createRateLimiter = ({ windowMs, max, keyPrefix = 'rl', message = 'Too many requests, please try again later.' }) => {
  return (req, res, next) => {
    const now = Date.now();
    const ip = getClientIp(req);
    const userKey = req.user?._id?.toString?.() || req.auth?.()?.userId || 'anon';
    const key = `${keyPrefix}:${ip}:${userKey}:${req.path}`;
    const entry = buckets.get(key);

    if (!entry || now > entry.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        success: false,
        statusCode: 429,
        message,
        data: null,
        errors: [`Rate limit exceeded. Retry after ${retryAfter}s`],
        requestId: req.requestId || null,
      });
    }
    return next();
  };
};

export const cleanupRateLimitBuckets = () => {
  const now = Date.now();
  for (const [key, value] of buckets.entries()) {
    if (!value || now > value.resetAt) buckets.delete(key);
  }
};
setInterval(cleanupRateLimitBuckets, 60_000).unref?.();