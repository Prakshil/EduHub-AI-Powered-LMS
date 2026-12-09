import { logger } from '../utils/logger.js';

export const requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    const meta = {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: ms,
      userId: req.user?._id?.toString?.(),
      role: req.user?.role,
      ip: req.ip,
    };
    if (res.statusCode >= 500) logger.error('request.completed', meta);
    else if (res.statusCode >= 400) logger.warn('request.completed', meta);
    else logger.info('request.completed', meta);
  });
  next();
};