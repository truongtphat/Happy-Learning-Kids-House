import { describe, expect, it } from 'vitest';

import { ACTIVITY_TYPES } from './activities';
import { authoringOf, PLACEHOLDER } from './authoring';
import { buildLessonPack } from './testing/build-lesson-pack';
import { validateLessonPack } from './validate';

function valueAt(source: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], source);
}

describe.each(ACTIVITY_TYPES)('authoring of %s', (type) => {
  const { type: ownType, create, texts, items, mapItems, spoken, sample } = authoringOf(type);

  it('belongs to its type', () => {
    expect([ownType, sample.type, create('a1').type]).toEqual([type, type, type]);
  });

  it('creates a valid activity with only placeholders to replace', () => {
    const created = create('a7');
    expect(created.id).toBe('a7');
    expect(validateLessonPack(buildLessonPack({ activities: [created] })).ok).toBe(true);
    for (const { value } of texts(created))
      expect([{ en: PLACEHOLDER }, { en: [PLACEHOLDER] }]).toContainEqual(value);
  });

  it('names where each text really is', () => {
    expect(texts(sample).length).toBeGreaterThan(0);
    for (const { field, value } of texts(sample)) expect(valueAt(sample, field)).toEqual(value);
  });

  it('changes every picture and nothing else', () => {
    const changed = mapItems(sample, (item) => ({ ...item, image: 'new.webp' }));
    expect(items(changed)).toEqual(items(sample).map((item) => ({ ...item, image: 'new.webp' })));
    expect(mapItems(sample, (item) => item)).toEqual(sample);
  });

  it('reads out the question first, and only texts it has', () => {
    expect(spoken[0]).toEqual({ slot: 'prompt', field: 'prompt' });
    for (const { field } of spoken) expect(valueAt(sample, field)).toHaveProperty('en');
  });
});
