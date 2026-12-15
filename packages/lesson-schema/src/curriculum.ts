import { z } from 'zod';

export const curriculumTagSchema = z.object({
  framework: z.enum(['cambridge-yle', 'vn-gdpt-2018']),
  level: z.string().optional(),
  subject: z.string().optional(),
  grade: z.number().int().min(1).max(5).optional(),
  code: z.string().min(1),
});

export type CurriculumTag = z.infer<typeof curriculumTagSchema>;
