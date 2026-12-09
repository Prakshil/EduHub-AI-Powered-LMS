import AuditLog from '../Models/auditLog.model.js';
import ApiResponse from '../utils/ApiResponse.js';

export const getAuditLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, action, resourceType, actorUserId, resourceId } = req.query;
    const query = {};
    if (action) query.action = action;
    if (resourceType) query.resourceType = resourceType;
    if (actorUserId) query.actorUserId = actorUserId;
    if (resourceId) query.resourceId = String(resourceId);

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      AuditLog.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      AuditLog.countDocuments(query),
    ]);

    res.status(200).json(new ApiResponse(200, {
      logs,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) }
    }, 'Audit logs fetched successfully'));
  } catch (error) { next(error); }
};