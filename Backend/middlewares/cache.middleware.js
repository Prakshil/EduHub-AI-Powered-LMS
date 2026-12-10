import { getCache, setCache } from '../utils/simpleCache.js';

export const cacheGet = (ttlSeconds = 30) => (req, res, next) => {
  if (req.method !== 'GET') return next();
  const key = `${req.originalUrl}|${req.user?._id || 'anon'}`;
  const hit = getCache(key);
  if (hit) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json(hit);
  }
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 200 && res.statusCode < 300) setCache(key, body, ttlSeconds);
    res.set('X-Cache', 'MISS');
    return originalJson(body);
  };
  next();
};