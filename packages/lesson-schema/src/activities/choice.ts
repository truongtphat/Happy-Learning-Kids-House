import { z } from 'zod';

export const choiceSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  image: z.string().optional(),
  correct: z.boolean().optional(),
});

export type Choice = z.infer<typeof choiceSchema>;
