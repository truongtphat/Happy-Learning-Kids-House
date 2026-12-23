import { z } from 'zod';

// Lessons, scenes and the catalog share the packs/ folder, so these names would clash with its own files.
const RESERVED_IDS: readonly string[] = ['scenes', 'art-corner', 'catalog'];

const isNotReserved = (id: string): boolean => !RESERVED_IDS.includes(id);
const RESERVED_MESSAGE = 'is a reserved name';

export const lessonIdSchema = z.string().min(1).refine(isNotReserved, RESERVED_MESSAGE);

export const sceneIdSchema = z
  .string()
  .max(40)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be lowercase letters, digits and hyphens')
  .refine(isNotReserved, RESERVED_MESSAGE);
