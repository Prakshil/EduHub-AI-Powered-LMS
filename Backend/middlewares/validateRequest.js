import ApiError from "../utils/ApiError.js";

export const requireFields = (fields = []) => (req, res, next) => {
  const missing = fields.filter((f) => {
    const v = req.body?.[f];
    return v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
  });
  if (missing.length) {
    return res.status(400).json(new ApiError(400, `Missing required fields: ${missing.join(', ')}`));
  }
  next();
};

export const validateEnum = (field, allowed = []) => (req, res, next) => {
  const v = req.body?.[field];
  if (v !== undefined && !allowed.includes(v)) {
    return res.status(400).json(new ApiError(400, `Invalid ${field}`));
  }
  next();
};