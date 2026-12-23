import { describe, expect, it } from 'vitest';

import { contentLanguage, resolveAudio, type VoiceInfo } from './voice-resolver';

const voices: VoiceInfo[] = [
  { id: 'voice-emma-gb', language: 'en', accent: 'en-GB' },
  { id: 'voice-jack-us', language: 'en', accent: 'en-US' },
  { id: 'voice-amy-gb', language: 'en', accent: 'en-GB' },
];

const slot = {
  en: { 'voice-jack-us': 'j.webm', 'voice-emma-gb': 'e.webm' },
};

describe('resolveAudio', () => {
  it('uses the chosen voice', () => {
    expect(resolveAudio(slot, 'en', 'voice-jack-us', voices)).toEqual({
      file: 'j.webm',
      voiceId: 'voice-jack-us',
    });
  });

  it('falls back to a voice with the same accent', () => {
    expect(resolveAudio(slot, 'en', 'voice-amy-gb', voices)).toEqual({
      file: 'e.webm',
      voiceId: 'voice-emma-gb',
    });
  });

  it('falls back to any voice', () => {
    expect(resolveAudio(slot, 'en', 'voice-unknown', voices)).toEqual({
      file: 'j.webm',
      voiceId: 'voice-jack-us',
    });
  });

  it('returns null when the language has no audio', () => {
    expect(
      resolveAudio({ en: { 'voice-jack-us': 'j.webm' } }, 'vi', 'voice-jack-us', voices),
    ).toBeNull();
  });

  it('returns null without a slot', () => {
    expect(resolveAudio(undefined, 'en', 'voice-jack-us', voices)).toBeNull();
  });
});

describe('contentLanguage', () => {
  it('language island content is English', () => {
    expect(contentLanguage('language', 'vi', undefined)).toBe('en');
    expect(contentLanguage('math', 'vi', undefined)).toBe('vi');
    expect(contentLanguage('language', 'en', 'vi')).toBe('vi');
  });
});
