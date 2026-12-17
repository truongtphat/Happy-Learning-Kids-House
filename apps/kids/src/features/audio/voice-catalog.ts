import type { Language } from '../../shared/i18n/i18n';
import type { VoiceInfo } from './voice-resolver';

// MVP catalog (audio & voices doc): one Vietnamese voice, one voice per English accent.
export const VOICES: VoiceInfo[] = [
  { id: 'voice-emma-gb', language: 'en', accent: 'en-GB' },
  { id: 'voice-jack-us', language: 'en', accent: 'en-US' },
  { id: 'voice-lan-vi', language: 'vi', accent: 'vi-VN' },
];

// Until voice settings exist (M3), "Let DreamyLearn choose" means these defaults.
const DEFAULT_VOICE: Record<Language, string> = { en: 'voice-emma-gb', vi: 'voice-lan-vi' };

export function preferredVoice(language: Language): string {
  return DEFAULT_VOICE[language];
}
