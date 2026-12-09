import { getAuth } from '@clerk/express';
import User from '../Models/user.model.js';
import ApiError from '../utils/ApiError.js';
import { fetchClerkUserAndUpsert } from '../services/clerkUserSync.service.js';

export const isAuthenticated = async (req, _res, next) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return next(new ApiError(401, 'Unauthorized'));

    let user = await User.findOne({ clerkId: userId, isDeleted: { $ne: true } });
    if (!user) {
      user = await fetchClerkUserAndUpsert(userId, { source: 'auth-middleware' });
    }

    if (!user || user.isDeleted) return next(new ApiError(401, 'User account is not available'));
    req.user = user;
    next();
  } catch (error) {
    next(new ApiError(401, 'Unauthorized', [error?.message || 'Invalid or missing Clerk session']));
  }
};

export default isAuthenticated;