import ApiError from '../utils/ApiError.js';

export const requireAuth = (req, _res, next) => {
  if (!req.user) return next(new ApiError(401, 'Authentication required'));
  return next();
};

export const requireRoles = (...roles) => {
  const allowed = roles.flat().filter(Boolean);
  return (req, _res, next) => {
    if (!req.user) return next(new ApiError(401, 'Authentication required'));
    if (!allowed.includes(req.user.role)) {
      return next(new ApiError(403, 'Access denied. Insufficient permissions.'));
    }
    return next();
  };
};

export const requireSelfOrRoles = (paramName = 'id', ...roles) => {
  const allowed = roles.flat().filter(Boolean);
  return (req, _res, next) => {
    if (!req.user) return next(new ApiError(401, 'Authentication required'));
    const isSelf = req.params?.[paramName] && req.user._id?.toString() === String(req.params[paramName]);
    const hasRole = allowed.includes(req.user.role);
    if (!isSelf && !hasRole) return next(new ApiError(403, 'Access denied.'));
    return next();
  };
};

export const hasRole = (user, ...roles) => roles.flat().includes(user?.role);