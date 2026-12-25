import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { validateScene, validateSceneDraft } from './validate';

// The API reads the same files (SceneContentRulesTests.cs), so both sides accept and refuse the same scenes.
const FOLDER = join(import.meta.dirname, 'testing', 'scenes');
const EXAMPLES = readdirSync(FOLDER).map((file) => ({
  file,
  content: JSON.parse(readFileSync(join(FOLDER, file), 'utf8')) as object,
}));

describe('scene examples shared with the API', () => {
  it.each(EXAMPLES)('$file', ({ file, content }) => {
    const canBeSaved = validateSceneDraft(content).ok;
    const canBePublished = validateScene({
      ...content,
      sceneId: 'forest',
      name: { en: 'Forest', vi: 'Khu rừng' },
    }).ok;
    expect({ canBeSaved, canBePublished }).toEqual({
      canBeSaved: !file.startsWith('refused-'),
      canBePublished: file.startsWith('publish-'),
    });
  });
});
