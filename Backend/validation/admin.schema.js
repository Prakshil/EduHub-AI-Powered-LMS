import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from './common.schema.js';

export const adminUsersQuerySchema = paginationQuerySchema.extend({
  role: z.enum(['user', 'teacher', 'admin']).optional(),
  includeDeleted: z.enum(['true', 'false']).optional(),
}).passthrough();

export const adminUserIdParamSchema = z.object({ id: objectIdSchema });
export const updateRoleSchema = z.object({ role: z.enum(['user', 'teacher', 'admin']) });
export const auditLogsQuerySchema = paginationQuerySchema.extend({
  action: z.string().trim().max(100).optional(),
  resourceType: z.string().trim().max(100).optional(),
  actorUserId: objectIdSchema.optional(),
  resourceId: z.string().trim().max(100).optional(),
}).passthrough();