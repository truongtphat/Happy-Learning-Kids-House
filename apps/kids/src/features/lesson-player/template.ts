import type { Language } from '@dreamylearn/language';
import type { Activity, ActivityType, AnswerRules, AudioSlot } from '@dreamylearn/lesson-schema';
import type { ComponentType } from 'react';

import type { NunuPose } from '../../shared/ui/nunu';

/** The part of a format of the lesson schema that playing it needs. */
type PlayableFormat<TActivity extends Activity, TAnswer> = {
  schema: { shape: { type: { value: TActivity['type'] } } };
  answer: AnswerRules<TActivity, TAnswer>;
};

export type CheckResult = 'none' | 'correct' | 'retry';

export type ActivityViewProps<TActivity extends Activity, TAnswer> = {
  activity: TActivity;
  answer: TAnswer;
  onAnswerChange: (answer: TAnswer) => void;
  /** Does the same as the Check button, for Enter in a field. */
  onSubmit?: () => void;
  result: CheckResult;
  /** Language of the question and its answers: the one the lesson teaches, else the child's. */
  contentLanguage: Language;
  uiLanguage: Language;
  assetUrl: (file: string) => string;
  /** Resolves false when there is no playable audio, so the view shows text instead. */
  playAudio: (slot: AudioSlot | undefined, language: Language) => Promise<boolean>;
};

/** What the player knows about one question format. */
export type RegisteredTemplate = AnswerRules<Activity, unknown> & {
  type: ActivityType;
  /** How Nunu waits while the child thinks. */
  pose: NunuPose;
  /** Fetched together with the lesson, so no question has to wait for its view. */
  loadView: () => Promise<ActivityView>;
};

export type ActivityView = ComponentType<ActivityViewProps<Activity, unknown>>;

// Safe: the player only hands a template activities of the type it is registered for.
export function registerTemplate<TActivity extends Activity, TAnswer>(
  format: PlayableFormat<TActivity, TAnswer>,
  player: {
    pose: NunuPose;
    loadView: () => Promise<ComponentType<ActivityViewProps<TActivity, TAnswer>>>;
  },
): RegisteredTemplate {
  return {
    type: format.schema.shape.type.value,
    ...format.answer,
    ...player,
  } as unknown as RegisteredTemplate;
}
