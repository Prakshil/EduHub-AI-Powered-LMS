import ApiError from '../utils/ApiError.js';

const formatZodIssues = (issues = []) =>
  issues.map((i) => ({
    path: Array.isArray(i.path) ? i.path.join('.') : String(i.path || ''),
    message: i.message,
    code: i.code,
  }));

export const validate = (schemas = {}) => (req, _res, next) => {
  try {
    for (const key of ['params', 'query', 'body']) {
      const schema = schemas[key];
      if (!schema) continue;
      const parsed = schema.safeParse(req[key]);
      if (!parsed.success) {
        return next(new ApiError(400, `Invalid ${key}`, formatZodIssues(parsed.error.issues)));
      }
      req[key] = parsed.data;
    }
    return next();
  } catch (err) {
    return next(err);
  }
};