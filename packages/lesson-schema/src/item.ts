import { z } from 'zod';

import { localizedTextSchema } from './localized-text';

// Target content (a letter, a number, an English word) is plain text; other labels are { en, vi }.
export const itemLabelSchema = z.union([z.string().min(1), localizedTextSchema]);

export const itemSchema = z.object({
  label: itemLabelSchema,
  hideLabel: z.boolean().optional(),
  image: z.string().min(1).optional(),
  symbol: z.string().min(1).max(8).optional(),
});

export type ItemLabel = z.infer<typeof itemLabelSchema>;
export type Item = z.infer<typeof itemSchema>;
