import { getAuth, clerkClient } from '@clerk/express';
import User from '../Models/user.model.js';
import ApiError from '../utils/ApiError.js';

const safeUsernameBase = (value) => {
  const base = String(value || 'user')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20);
  return base || 'user';
};

const makeUniqueUsername = async (seed) => {
  const base = safeUsernameBase(seed);
  let candidate = base;
  let i = 0;
  while (await User.findOne({ username: candidate }).select('_id').lean()) {
    i += 1;
    candidate = `${base}${i}`.slice(0, 30);
    if (i > 50) return `${base}${Date.now().toString().slice(-6)}`;
  }
  return candidate;
};

const syncLocalUserFromClerk = async (clerkUserId) => {
  let user = await User.findOne({ clerkId: clerkUserId });
  const clerkUser = await clerkClient.users.getUser(clerkUserId);
  const email = clerkUser.emailAddresses?.[0]?.emailAddress?.toLowerCase();
  const fullName = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ').trim();
  const usernameSeed = clerkUser.username || fullName || email?.split('@')[0] || `user_${clerkUserId.slice(-6)}`;
  const imageUrl = clerkUser.imageUrl;

  if (!user && email) {
    user = await User.findOne({ email });
  }

  if (!user) {
    const username = await makeUniqueUsername(usernameSeed);
    user = await User.create({
      clerkId: clerkUserId,
      username,
      email: email || `${clerkUserId}@clerk.local`,
      profileimage: imageUrl || undefined,
      role: 'user',
    });
    return user;
  }

  let changed = false;
  if (!user.clerkId) { user.clerkId = clerkUserId; changed = true; }
  if (email && user.email !== email) { user.email = email; changed = true; }
  if (imageUrl && !user.profileimage) { user.profileimage = imageUrl; changed = true; }
  if (changed) await user.save();
  return user;
};

// Requires a valid Clerk session and loads/creates the local DB user.
const auth = async (req, res, next) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      return res.status(401).json(new ApiError(401, 'Unauthorized: Please sign in'));
    }

    const user = await syncLocalUserFromClerk(userId);
    if (!user) {
      return res.status(401).json(new ApiError(401, 'Unauthorized: User not found'));
    }

    req.auth = getAuth(req);
    req.user = user; // local DB user (used by existing controllers)
    next();
  } catch (error) {
    console.error('Clerk auth error:', error?.message || error);
    return res.status(401).json(new ApiError(401, 'Unauthorized: Invalid or expired session'));
  }
};

export const isAuthenticated = auth;
export default auth;
