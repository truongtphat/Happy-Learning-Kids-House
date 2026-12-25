import { DEFAULT_LANGUAGE, type Language, LANGUAGES } from '@dreamylearn/language';
import {
  type AcceptedAnswers,
  type Activity,
  type ItemLabel,
  type LocalizedText,
  validateLessonPack,
} from '@dreamylearn/lesson-schema';
import { authoringOf, PLACEHOLDER, type TextName } from '@dreamylearn/lesson-schema/authoring';

import type { LessonDraft } from './draft-ops';
import { parseIssue } from './schema-issue';

/** A text to show: a translation key with its values, or the schema's own words. */
type CheckText =
  { key: string; fieldKey?: string; values?: Record<string, number> } | { schemaText: string };

export type LessonCheck = {
  /** Where the problem is in the lesson, for example `activities.0.prompt.vi`. */
  path: string;
  activityIndex?: number;
  /** The same place inside the lesson details or the activity: `prompt.vi`. */
  field: string;
  text: CheckText;
};

type TextField = {
  field: string;
  labelKey: string;
  number?: number;
  value: ItemLabel | AcceptedAnswers | undefined;
};

const TEXT_LABELS: Record<TextName, string> = {
  choice: 'editor.choice.choiceNumber',
  'target-caption': 'editor.choice.targetCaption',
  'counted-object': 'editor.count.objectLabel',
  'pair-item': 'editor.pairs.itemLabel',
  'pair-target': 'editor.pairs.targetLabel',
  'sequence-item': 'editor.sequence.position',
  group: 'editor.groups.groupLabel',
  'group-item': 'editor.groups.itemNumber',
  'blank-text': 'editor.blanks.sentence',
  'blank-answer': 'editor.blanks.answer',
  'extra-tile': 'editor.blanks.tileText',
  'accepted-answers': 'editor.answers.title',
  'sample-answer': 'editor.answers.sample',
};

const CUSTOM_SCHEMA_TEXTS: Record<string, string> = {
  'must have exactly one correct choice': 'editor.checks.oneCorrect',
  'must have at least two correct choices': 'editor.checks.twoCorrect',
  'must not have an empty group': 'editor.checks.emptyGroup',
  'must have at least one wrong choice': 'editor.checks.oneWrong',
  'must have either accepted answers or a sample': 'editor.checks.answerKind',
  'must have a question with a right answer': 'editor.checks.needsRight',
  'must have each blank once': 'editor.checks.blankOnce',
  'has an unknown blank': 'editor.checks.unknownBlank',
  'must have 2 to 6 tiles': 'editor.checks.tileCount',
  'must be one letter': 'editor.checks.oneLetter',
  'must be a number from 0 to 999': 'editor.checks.numberRange',
  'must have one blank for a number': 'editor.blanks.numberHelp',
  'must have no extra tiles for a number': 'editor.blanks.numberHelp',
};
const COUNT_MISSING = 'choices must include the count';

const GOALS = 'curriculum';
// The server also refuses a lesson that names no goal; without this the author would learn it only then.
const GOAL_MISSING: LessonCheck = {
  path: GOALS,
  field: GOALS,
  text: { key: 'editor.checks.goalMissing' },
};

function isMissing(text: string | string[] | undefined): boolean {
  if (Array.isArray(text)) return text.length === 0 || text.some(isMissing);
  const trimmed = text?.trim() ?? '';
  return trimmed === '' || trimmed === PLACEHOLDER;
}

function activityTexts(activity: Activity): TextField[] {
  const { prompt, hint, feedback } = activity;
  return [
    { field: 'prompt', labelKey: 'editor.fields.prompt', value: prompt },
    // The hint is optional: it only counts once somebody started it.
    ...(hint ? [{ field: 'hint', labelKey: 'editor.fields.hint', value: hint }] : []),
    { field: 'feedback.correct', labelKey: 'editor.fields.correct', value: feedback?.correct },
    { field: 'feedback.retry', labelKey: 'editor.fields.retry', value: feedback?.retry },
    ...authoringOf(activity.type)
      .texts(activity)
      .map(({ name, ...text }) => ({ ...text, labelKey: TEXT_LABELS[name] })),
  ];
}

function missingTexts(fields: TextField[], activityIndex?: number): LessonCheck[] {
  const base = activityIndex === undefined ? '' : `activities.${activityIndex}.`;

  function check({ field, labelKey, number }: TextField, language: Language): LessonCheck {
    return {
      path: `${base}${field}.${language}`,
      activityIndex,
      field: `${field}.${language}`,
      text: {
        key: `editor.checks.${language}Missing`,
        fieldKey: labelKey,
        values: number === undefined ? undefined : { number },
      },
    };
  }

  return fields.flatMap((textField) => {
    const { value } = textField;
    // A plain label is the same in every language.
    if (typeof value === 'string')
      return isMissing(value) ? [check(textField, DEFAULT_LANGUAGE)] : [];
    const text: Partial<LocalizedText | AcceptedAnswers> = value ?? {};
    return LANGUAGES.filter((language) => isMissing(text[language])).map((language) =>
      check(textField, language),
    );
  });
}

// JSON edited by hand can leave out whole parts; the schema then reports them instead.
function readMissingTexts(activity: Activity, index: number): LessonCheck[] {
  try {
    return missingTexts(activityTexts(activity), index);
  } catch {
    return [];
  }
}

function schemaChecks(draft: LessonDraft): LessonCheck[] {
  const result = validateLessonPack(draft);
  if (result.ok) return [];
  return result.errors.map((line) => {
    const { path, message, activityIndex } = parseIssue(line);
    if (path.startsWith(GOALS)) return GOAL_MISSING;
    const field = activityIndex === undefined ? path : path.split('.').slice(2).join('.');
    return { path, activityIndex, field, text: schemaText(draft, path, message, activityIndex) };
  });
}

function schemaText(
  draft: LessonDraft,
  path: string,
  message: string,
  activityIndex: number | undefined,
): CheckText {
  const isEmptyLesson = path === 'activities' && !draft.activities?.length;
  const key = isEmptyLesson ? 'editor.checks.needsRight' : CUSTOM_SCHEMA_TEXTS[message];
  if (key) return { key };
  const activity = activityIndex === undefined ? undefined : draft.activities?.[activityIndex];
  if (message === COUNT_MISSING && activity?.type === 'count-objects') {
    return { key: 'editor.checks.missingCount', values: { count: activity.count } };
  }
  return { schemaText: `${path || '/'}: ${message}` };
}

/** Everything to fix before review: lesson details first, then the activities in order. */
export function collectChecks(draft: LessonDraft): LessonCheck[] {
  const texts = [
    ...missingTexts([
      { field: 'objective', labelKey: 'editor.fields.objective', value: draft.objective },
    ]),
    ...(draft.curriculum?.length ? [] : [GOAL_MISSING]),
    ...(draft.activities ?? []).flatMap(readMissingTexts),
  ];
  // "prompt.en is empty" from the schema is the same problem as "Prompt: English is missing".
  const isAlreadyListed = (path: string) =>
    texts.some((check) => check.path === path || check.path.startsWith(`${path}.`));
  const others = schemaChecks(draft).filter(
    (check) => !('schemaText' in check.text) || !isAlreadyListed(check.path),
  );
  // The schema can report one problem in two ways, which reads the same here.
  const unique = new Map([...texts, ...others].map((check) => [JSON.stringify(check), check]));
  return [...unique.values()].sort(
    (first, second) => (first.activityIndex ?? -1) - (second.activityIndex ?? -1),
  );
}
