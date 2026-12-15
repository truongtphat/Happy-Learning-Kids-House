import { z } from 'zod';

// Audio slot: language -> voiceId -> file, e.g. { en: { "voice-emma-gb": "file.webm" } }.
const voiceFilesSchema = z.record(z.string().min(1), z.string().min(1));

export const audioSlotSchema = z.object({
  en: voiceFilesSchema.optional(),
  vi: voiceFilesSchema.optional(),
});

export type AudioSlot = z.infer<typeof audioSlotSchema>;
