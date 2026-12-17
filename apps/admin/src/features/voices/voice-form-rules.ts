// Mirrors Features/Voices/VoiceRequests.cs. The server decides; these rules give the author an answer before the call.
import type { components } from '@dreamylearn/api-client';

export type VoiceRequest = components['schemas']['VoiceRequest'];
export type VoiceKind = 'human' | 'tts';

export interface VoiceFormValues {
  name: string;
  locale: string;
  kind: VoiceKind;
  ttsProviderVoice: string;
  accent: string;
}

export type VoiceFormIssue =
  'nameLength' | 'providerVoiceRequired' | 'providerVoiceForbidden' | 'accentLength';

const NAME_MAX = 60;
const PROVIDER_VOICE_MAX = 100;
const ACCENT_MAX = 40;

export function validateVoiceForm(values: VoiceFormValues): VoiceFormIssue[] {
  const issues: VoiceFormIssue[] = [];
  const name = values.name.trim();
  const providerVoice = values.ttsProviderVoice.trim();
  const accent = values.accent.trim();

  if (name.length < 1 || name.length > NAME_MAX) issues.push('nameLength');
  if (
    values.kind === 'tts' &&
    (providerVoice.length < 1 || providerVoice.length > PROVIDER_VOICE_MAX)
  ) {
    issues.push('providerVoiceRequired');
  }
  if (values.kind === 'human' && providerVoice.length > 0) issues.push('providerVoiceForbidden');
  if (accent.length > ACCENT_MAX) issues.push('accentLength');

  return issues;
}

export function toVoiceRequest(values: VoiceFormValues, sampleUrl: string | null): VoiceRequest {
  const accent = values.accent.trim();
  return {
    name: values.name.trim(),
    locale: values.locale,
    kind: values.kind,
    ttsProviderVoice: values.kind === 'tts' ? values.ttsProviderVoice.trim() : null,
    accent: accent.length > 0 ? accent : null,
    sampleUrl,
  };
}
