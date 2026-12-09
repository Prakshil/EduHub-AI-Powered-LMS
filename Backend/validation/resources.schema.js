import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from './common.schema.js';

export const idParam = z.object({ id: objectIdSchema });
export const examIdParam = z.object({ examId: objectIdSchema });
export const courseIdParam = z.object({ courseId: objectIdSchema });
export const teacherIdParam = z.object({ teacherId: objectIdSchema });
export const studentIdParam = z.object({ studentId: objectIdSchema });

export const courseCreateSchema = z.object({
  subject: objectIdSchema.optional(),
  subjectCodeName: z.string().trim().min(1).optional(),
  semester: objectIdSchema,
  teacher: objectIdSchema.optional().nullable(),
  section: z.string().trim().max(20).optional(),
  maxCapacity: z.coerce.number().int().min(1).max(500).optional(),
  schedule: z.any().optional(),
  syllabus: z.any().optional(),
  prerequisites: z.array(objectIdSchema).optional(),
  description: z.string().trim().max(2000).optional(),
  gradingPolicy: z.any().optional(),
  isActive: z.boolean().optional(),
  status: z.enum(['upcoming', 'ongoing', 'completed']).optional(),
}).passthrough().refine((v) => v.subject || v.subjectCodeName, { message: 'subject or subjectCodeName is required' });

export const courseUpdateSchema = z.object({}).passthrough();
export const assignTeacherSchema = z.object({ teacherId: objectIdSchema });

export const assignmentCreateSchema = z.object({
  title: z.string().trim().min(1),
  courseId: objectIdSchema,
  dueDate: z.string().or(z.date()),
  description: z.string().optional(),
  instructions: z.string().optional(),
  totalPoints: z.coerce.number().min(0).optional(),
  type: z.string().optional(),
}).passthrough();
export const examGenerateSchema = z.object({
  assignmentId: objectIdSchema.optional(),
  title: z.string().trim().min(1).optional(),
  courseId: objectIdSchema.optional(),
  topic: z.string().trim().min(1).optional(),
  difficulty: z.string().optional(),
  questionCount: z.coerce.number().int().min(1).max(100).optional(),
  totalPoints: z.coerce.number().min(1).optional(),
}).passthrough();

export const examSubmitSchema = z.object({
  answers: z.array(z.any()).min(1),
}).passthrough();

export const announcementCreateSchema = z.object({
  title: z.string().trim().min(1),
  content: z.string().trim().min(1),
}).passthrough();

export const subjectCreateSchema = z.object({ name: z.string().trim().min(1), code: z.string().trim().min(1) }).passthrough();
export const semesterCreateSchema = z.object({
  name: z.string().trim().min(1),
  academicYear: z.string().trim().min(1),
  startDate: z.string().or(z.date()),
  endDate: z.string().or(z.date()),
}).passthrough();

export const gradeCreateSchema = z.object({}).passthrough();
export const paginationSchema = paginationQuerySchema;