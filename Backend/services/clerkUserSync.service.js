import User from '../Models/user.model.js';
import { clerkClient } from '@clerk/express';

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

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const shapeFromClerkUser = (clerkUser) => {
  const email = normalizeEmail(clerkUser?.emailAddresses?.[0]?.emailAddress || clerkUser?.email_addresses?.[0]?.email_address);
  const fullName = [clerkUser?.firstName ?? clerkUser?.first_name, clerkUser?.lastName ?? clerkUser?.last_name].filter(Boolean).join(' ').trim();
  const usernameSeed = clerkUser?.username || fullName || email?.split('@')[0] || `user_${String(clerkUser?.id || '').slice(-6) || 'clerk'}`;
  return {
    clerkId: clerkUser?.id,
    email,
    fullName,
    usernameSeed,
    imageUrl: clerkUser?.imageUrl || clerkUser?.image_url || undefined,
    deleted: Boolean(clerkUser?.deleted),
  };
};

export const upsertLocalUserFromClerk = async (clerkUserLike, { source = 'clerk', allowCreate = true } = {}) => {
  const shaped = shapeFromClerkUser(clerkUserLike);
  if (!shaped.clerkId) throw new Error('Missing Clerk user id');
  if (shaped.deleted) {
    return await markLocalUserDeletedByClerkId(shaped.clerkId, { source });
  }

  let user = await User.findOne({ clerkId: shaped.clerkId });
  if (!user && shaped.email) user = await User.findOne({ email: shaped.email });

  if (!user) {
    if (!allowCreate) return null;
    user = await User.create({
      clerkId: shaped.clerkId,
      email: shaped.email || `${shaped.clerkId}@clerk.local`,
      username: await makeUniqueUsername(shaped.usernameSeed),
      role: 'user',
      profileimage: shaped.imageUrl || 'https://imgs.search.brave.com/FWHa9QRttw1JSSHVgTxnaCCKeCisCTYKWv3idxlo3AI/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly93d3cu/c3ZncmVwby5jb20v/c2hvdy8zMzU0NTUv/cHJvZmlsZS1kZWZh/dWx0LnN2Zw',
      skills: [],
      profileCompleted: false,
      isDeleted: false,
      lastSyncedAt: new Date(),
      syncSource: source,
    });
    return user;
  }

  const patch = {};
  if (!user.clerkId) patch.clerkId = shaped.clerkId;
  if (shaped.email && user.email !== shaped.email) patch.email = shaped.email;
  if (shaped.imageUrl && user.profileimage !== shaped.imageUrl) patch.profileimage = shaped.imageUrl;
  if (!user.username) patch.username = await makeUniqueUsername(shaped.usernameSeed);
  patch.lastSyncedAt = new Date();
  patch.syncSource = source;
  if (user.isDeleted) { patch.isDeleted = false; patch.deletedAt = null; }

  // Never auto-escalate roles from Clerk payload.
  if (Object.keys(patch).length) {
    user = await User.findByIdAndUpdate(user._id, { $set: patch }, { new: true });
  } else {
    user.lastSyncedAt = new Date();
    user.syncSource = source;
    await user.save();
  }
  return user;
};

export const fetchClerkUserAndUpsert = async (clerkUserId, options = {}) => {
  const clerkUser = await clerkClient.users.getUser(clerkUserId);
  return await upsertLocalUserFromClerk(clerkUser, options);
};

export const markLocalUserDeletedByClerkId = async (clerkId, { source = 'clerk-webhook' } = {}) => {
  if (!clerkId) return null;
  const user = await User.findOne({ clerkId });
  if (!user) return null;
  user.isDeleted = true;
  user.deletedAt = new Date();
  user.lastSyncedAt = new Date();
  user.syncSource = source;
  // Keep record for LMS history; anonymize minimally to avoid future conflicts.
  if (user.email && !user.email.startsWith('deleted+')) {
    user.email = `deleted+${user._id}@deleted.local`;
  }
  await user.save();
  return user;
};