import { z } from 'zod';
import { objectIdSchema } from './common.schema.js';

export const enrollSchema = z.object({ courseId: objectIdSchema });
export const adminEnrollSchema = z.object({ courseId: objectIdSchema, studentId: objectIdSchema });
export const enrollmentIdParamSchema = z.object({ enrollmentId: objectIdSchema });
export const enrollmentIdParamSchemaAlias = z.object({ id: objectIdSchema });
export const courseIdParamSchema = z.object({ courseId: objectIdSchema });
export const studentIdParamSchema = z.object({ studentId: objectIdSchema });
export const progressSchema = z.object({ progress: z.coerce.number().min(0).max(100) });
export const scoresSchema = z.object({
  assignmentScore: z.coerce.number().min(0).max(100).optional(),
  midtermScore: z.coerce.number().min(0).max(100).optional(),
  finalScore: z.coerce.number().min(0).max(100).optional(),
  attendanceScore: z.coerce.number().min(0).max(100).optional(),
  participationScore: z.coerce.number().min(0).max(100).optional(),
}).passthrough();