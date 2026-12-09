import AuditLog from '../Models/auditLog.model.js';

const sanitize = (value) => {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(sanitize);
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (/password|token|secret|authorization/i.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitize(v);
      }
    }
    return out;
  }
  return value;
};

export const recordAudit = async (req, {
  action,
  resourceType,
  resourceId,
  before = null,
  after = null,
  status = 'success',
  message = '',
  metadata = {},
}) => {
  try {
    await AuditLog.create({
      actorUserId: req.user?._id,
      actorClerkId: req.auth?.()?.userId || req.user?.clerkId,
      actorRole: req.user?.role,
      actorEmail: req.user?.email,
      action,
      resourceType,
      resourceId: resourceId == null ? undefined : String(resourceId),
      status,
      message,
      before: sanitize(before),
      after: sanitize(after),
      metadata: sanitize(metadata),
      requestId: req.requestId,
      ip: req.ip,
      userAgent: req.headers?.['user-agent'],
    });
  } catch (err) {
    // Audit logging must not break the main request.
    console.error('Audit log write failed:', err?.message || err);
  }
};