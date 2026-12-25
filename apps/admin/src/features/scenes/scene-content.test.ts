import { buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { describe, expect, it } from 'vitest';

import { readSceneContent } from './scene-content';

describe('readSceneContent', () => {
  it('reads a scene as the API writes it', () => {
    const scene = buildSceneDraft();
    const [bird] = scene.friends;
    const content = {
      ...scene,
      background: null,
      friends: [bird!, { ...bird!, id: 'f2', phonePlace: null }],
      cheer: { kind: 'none', crossing: null },
    };
    const read = readSceneContent({ content });
    expect(read).not.toHaveProperty('background');
    expect(read?.friends[0]).toEqual(bird);
    expect(read?.friends[1]).not.toHaveProperty('phonePlace');
    expect(read?.cheer).toEqual({ kind: 'none' });
  });

  it('refuses anything else', () => {
    expect(readSceneContent({ content: {} as never })).toBeUndefined();
  });
});
