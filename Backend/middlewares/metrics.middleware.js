import { logger } from '../utils/logger.js';

export const requestMetrics = (req, res, next) => {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    // Headers are already sent at finish; log/metric only.
    if (ms > 1000) {
      logger.warn('request.slow', { requestId: req.requestId, method: req.method, path: req.originalUrl, durationMs: Number(ms.toFixed(1)), statusCode: res.statusCode });
    }
  });
  next();
};