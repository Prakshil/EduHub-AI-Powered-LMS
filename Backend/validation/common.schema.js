import { z } from 'zod';

export const objectIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid ObjectId');

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(10).optional(),
  search: z.string().trim().max(200).optional(),
  sort: z.string().trim().max(100).optional(),
  order: z.enum(['asc', 'desc']).optional(),
}).passthrough();

export const idParamSchema = (name = 'id') => z.object({ [name]: objectIdSchema });