import type { Activity, ActivityType, AudioSlot } from '@dreamylearn/lesson-schema';
import type { ComponentType } from 'react';

import type { Language } from '../../shared/i18n/i18n';

export type CheckResult = 'none' | 'correct' | 'retry';

export type ActivityViewProps<TActivity extends Activity, TAnswer> = {
  activity: TActivity;
  answer: TAnswer;
  onAnswerChange: (answer: TAnswer) => void;
  result: CheckResult;
  /** Language of the target content: always English on Language Island. */
  contentLanguage: Language;
  uiLanguage: Language;
  assetUrl: (file: string) => string;
  /** Resolves false when there is no playable audio, so the view shows text instead. */
  playAudio: (slot: AudioSlot | undefined, language: Language) => Promise<boolean>;
};

export type ActivityTemplate<TActivity extends Activity, TAnswer> = {
  type: TActivity['type'];
  emptyAnswer: (activity: TActivity) => TAnswer;
  isComplete: (activity: TActivity, answer: TAnswer) => boolean;
  isCorrect: (activity: TActivity, answer: TAnswer) => boolean;
  View: ComponentType<ActivityViewProps<TActivity, TAnswer>>;
};

/** Type-erased template, so one registry can hold all five. */
export type RegisteredTemplate = {
  type: ActivityType;
  emptyAnswer: (activity: Activity) => unknown;
  isComplete: (activity: Activity, answer: unknown) => boolean;
  isCorrect: (activity: Activity, answer: unknown) => boolean;
  View: ComponentType<ActivityViewProps<Activity, unknown>>;
};

// Safe: the player only hands a template activities of the type it is registered for.
export function registerTemplate<TActivity extends Activity, TAnswer>(
  template: ActivityTemplate<TActivity, TAnswer>,
): RegisteredTemplate {
  return template as unknown as RegisteredTemplate;
}
