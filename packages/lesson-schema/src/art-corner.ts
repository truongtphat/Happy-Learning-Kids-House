import { z } from 'zod';

import { localizedTextSchema } from './localized-text';
import { packFilePathSchema } from './pack-manifest';

export const COLORING_THEMES = [
  'friends',
  'sea',
  'garden',
  'space',
  'dinosaurs',
  'farm',
  'forest',
  'other',
] as const;
export const MAX_COLORING_PICTURES = 60;
export const MAX_CRAYON_BOXES = 6;
export const MAX_CRAYONS_PER_BOX = 12;
export const MIN_CRAYON_SIZES = 2;
export const MAX_CRAYON_SIZES = 6;
/** Points on the paper, which is 1400 wide. */
export const THINNEST_CRAYON = 6;
export const THICKEST_CRAYON = 180;

const idSchema = z.string().min(1).max(64);

export const coloringPictureSchema = z.object({
  id: idSchema,
  name: localizedTextSchema,
  theme: z.enum(COLORING_THEMES),
  image: packFilePathSchema.regex(/\.(webp|png)$/, 'must be a .webp or .png file'),
});

export const crayonColorSchema = z.string().regex(/^#[0-9a-f]{6}$/, 'must be a color like #d8433b');

export const crayonBoxSchema = z.object({
  id: idSchema,
  name: localizedTextSchema,
  colors: z.array(crayonColorSchema).min(1).max(MAX_CRAYONS_PER_BOX),
});

export const crayonSizesSchema = z
  .array(z.number().int().min(THINNEST_CRAYON).max(THICKEST_CRAYON))
  .min(MIN_CRAYON_SIZES)
  .max(MAX_CRAYON_SIZES)
  .refine(isRising, 'must go from thin to thick');

/** `packs/art-corner/art-corner.json`: only what children may see. */
export const artCornerSchema = z.object({
  schemaVersion: z.literal(1),
  pictures: z.array(coloringPictureSchema).max(MAX_COLORING_PICTURES).superRefine(refuseSameIds),
  boxes: z.array(crayonBoxSchema).min(1).max(MAX_CRAYON_BOXES).superRefine(refuseSameIds),
  sizes: crayonSizesSchema,
});

export type ColoringTheme = (typeof COLORING_THEMES)[number];
export type ColoringPicture = z.infer<typeof coloringPictureSchema>;
export type CrayonBox = z.infer<typeof crayonBoxSchema>;
export type ArtCorner = z.infer<typeof artCornerSchema>;

function isRising(sizes: readonly number[]): boolean {
  return sizes.every((size, index) => index === 0 || size > sizes[index - 1]!);
}

function refuseSameIds(entries: readonly { id: string }[], ctx: z.RefinementCtx): void {
  entries.forEach(({ id }, index) => {
    if (entries.findIndex((entry) => entry.id === id) < index) {
      ctx.addIssue({ code: 'custom', path: [index, 'id'], message: 'duplicate id' });
    }
  });
}
