import { z } from 'zod';

// Flat file names only: no folders, no "..", so a manifest can't point outside its pack.
export const packFilePathSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9._-]*$/i, 'must be a flat file name');
export const languageSchema = z.enum(['en', 'vi']);

export const packFileSchema = z.object({
  path: packFilePathSchema,
  bytes: z.number().int().min(0),
  kind: z.enum(['lesson', 'image', 'audio']),
  lang: languageSchema.optional(),
  voiceId: z.string().min(1).optional(),
});

export const packManifestSchema = z
  .object({
    schemaVersion: z.literal(1),
    lessonId: z.string().min(1),
    version: z.number().int().min(1),
    files: z.array(packFileSchema).min(1),
  })
  .superRefine((manifest, ctx) => {
    const lessonFiles = manifest.files.filter((file) => file.kind === 'lesson');
    if (lessonFiles.length !== 1 || lessonFiles[0]?.path !== 'lesson.json') {
      ctx.addIssue({
        code: 'custom',
        path: ['files'],
        message: 'must list exactly one lesson.json',
      });
    }
    const seen = new Set<string>();
    manifest.files.forEach((file, index) => {
      if (seen.has(file.path)) {
        ctx.addIssue({
          code: 'custom',
          path: ['files', index, 'path'],
          message: 'duplicate file path',
        });
      }
      seen.add(file.path);
      if (file.kind === 'audio' && (!file.lang || !file.voiceId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['files', index],
          message: 'audio needs lang and voiceId',
        });
      }
    });
  });

export type Language = z.infer<typeof languageSchema>;
export type PackFile = z.infer<typeof packFileSchema>;
export type PackManifest = z.infer<typeof packManifestSchema>;
