import { z } from 'zod';

import { localizedTextSchema } from './localized-text';
import { packFilePathSchema } from './pack-manifest';
import { sceneIdSchema } from './reserved-ids';

export const HEAD_ITEMS = [
  'none',
  'leaf-crown',
  'diving-mask',
  'astronaut-visor',
  'flower-wreath',
  'straw-hat',
  'explorer-hat',
  'glasses',
  'party-hat',
] as const;
export const SCARF_COLORS = ['mustard', 'coral', 'teal', 'lilac', 'cream'] as const;
export const BACKPACK_COLORS = ['blue', 'green', 'rose', 'plum', 'sand'] as const;
export const FRIEND_MOVES = ['none', 'hop', 'swim', 'crawl'] as const;
export const CHEER_KINDS = ['none', 'petals', 'bubbles', 'stars', 'leaves'] as const;
export const MAX_FRIENDS = 6;

const sceneImageSchema = packFilePathSchema.regex(/\.webp$/, 'must be a .webp file');
const positionSchema = z.number().min(-10).max(110);

/** Percent of the play area. `bottom` is measured from the ground, so feet stay on it on every screen. */
export const scenePlaceSchema = z.object({
  x: positionSchema,
  bottom: positionSchema,
  width: z.number().min(2).max(40),
});

export const outfitSchema = z.object({
  head: z.enum(HEAD_ITEMS),
  scarf: z.enum(SCARF_COLORS),
  backpack: z.enum(BACKPACK_COLORS),
});

export const sceneFriendSchema = z.object({
  id: z.string().min(1).max(40),
  image: sceneImageSchema,
  place: scenePlaceSchema,
  /** Left out: the friend is hidden on phones. */
  phonePlace: scenePlaceSchema.optional(),
  turn: z.number().min(-180).max(180).default(0),
  flip: z.boolean().default(false),
  move: z.enum(FRIEND_MOVES),
});

export const cheerSchema = z.object({
  kind: z.enum(CHEER_KINDS),
  /** A picture of the scene that crosses the screen during the cheer. */
  crossing: sceneImageSchema.optional(),
});

const sceneFields = z.object({
  schemaVersion: z.literal(1),
  sceneId: sceneIdSchema,
  name: localizedTextSchema,
  background: sceneImageSchema,
  outfit: outfitSchema,
  friends: z.array(sceneFriendSchema).max(MAX_FRIENDS),
  cheer: cheerSchema,
});

function refuseDoubleFriends({ friends }: { friends: SceneFriend[] }, ctx: z.RefinementCtx): void {
  const seenIds = new Set<string>();
  friends.forEach((friend, index) => {
    if (seenIds.has(friend.id)) {
      ctx.addIssue({
        code: 'custom',
        path: ['friends', index, 'id'],
        message: 'duplicate friend id',
      });
    }
    seenIds.add(friend.id);
  });
}

export const sceneSchema = sceneFields.superRefine(refuseDoubleFriends);

/** What the Studio edits: the server keeps id and name beside it, and the background may still be missing. */
export const sceneDraftSchema = sceneFields
  .omit({ sceneId: true, name: true })
  .partial({ background: true })
  .superRefine(refuseDoubleFriends);

export const sceneRefSchema = z.object({
  sceneId: sceneIdSchema,
  version: z.number().int().min(1),
});

export type ScenePlace = z.infer<typeof scenePlaceSchema>;
export type Outfit = z.infer<typeof outfitSchema>;
export type SceneFriend = z.infer<typeof sceneFriendSchema>;
export type Cheer = z.infer<typeof cheerSchema>;
export type Scene = z.infer<typeof sceneSchema>;
export type SceneDraft = z.infer<typeof sceneDraftSchema>;
export type SceneRef = z.infer<typeof sceneRefSchema>;

/** Every picture a scene needs, each once. */
export function sceneImages(scene: Scene | SceneDraft): string[] {
  const images = scene.friends.map((friend) => friend.image);
  if (scene.background) images.unshift(scene.background);
  if (scene.cheer.crossing) images.push(scene.cheer.crossing);
  return [...new Set(images)];
}
