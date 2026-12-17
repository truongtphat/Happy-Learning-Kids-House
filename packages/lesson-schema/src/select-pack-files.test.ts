import { describe, expect, it } from 'vitest';

import { packBytes, selectPackFiles } from './select-pack-files';
import { buildManifest } from './testing/build-catalog';

const pickFirst = (_language: string, voiceIds: string[]) => voiceIds[0];

describe('pack file selection', () => {
  it('keeps the lesson and images', () => {
    const paths = selectPackFiles(buildManifest(), [], pickFirst).map((file) => file.path);
    expect(paths).toEqual(['lesson.json', 'cat.webp']);
  });

  it('one voice per language', () => {
    const paths = selectPackFiles(buildManifest(), ['en'], () => 'voice-jack-us').map(
      (file) => file.path,
    );
    expect(paths).toContain('a1-prompt-en-jack.webm');
    expect(paths).not.toContain('a1-prompt-en-emma.webm');
    expect(paths).not.toContain('a1-prompt-vi-lan.webm');
  });

  it('both languages when needed', () => {
    const paths = selectPackFiles(buildManifest(), ['en', 'vi'], pickFirst).map(
      (file) => file.path,
    );
    expect(paths).toContain('a1-prompt-en-emma.webm');
    expect(paths).toContain('a1-prompt-vi-lan.webm');
  });

  it('no audio when no voice is picked', () => {
    const files = selectPackFiles(buildManifest(), ['en', 'vi'], () => undefined);
    expect(files.some((file) => file.kind === 'audio')).toBe(false);
  });

  it('adds up bytes', () => {
    const files = selectPackFiles(buildManifest(), ['en'], () => 'voice-emma-gb');
    expect(packBytes(files)).toBe(1200 + 5000 + 8000);
  });
});
