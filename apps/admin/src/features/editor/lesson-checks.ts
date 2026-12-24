import { DEFAULT_LANGUAGE, type Language, LANGUAGES } from '@dreamylearn/language';
import {
  type Activity,
  type ItemLabel,
  type LocalizedText,
  validateLessonPack,
} from '@dreamylearn/lesson-schema';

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
  value: ItemLabel | undefined;
};

// What a new activity starts with (activity-defaults.ts).
const PLACEHOLDER = '…';

const CUSTOM_SCHEMA_TEXTS: Record<string, string> = {
  'must have exactly one correct choice': 'editor.checks.oneCorrect',
};
const COUNT_MISSING = 'choices must include the count';

function isMissing(text: string | undefined): boolean {
  const trimmed = text?.trim() ?? '';
  return trimmed === '' || trimmed === PLACEHOLDER;
}

function numberedLabels(
  items: { label: ItemLabel }[],
  listName: string,
  labelKey: string,
): TextField[] {
  return items.map((item, index) => ({
    field: `${listName}.${index}.label`,
    labelKey,
    number: index + 1,
    value: item.label,
  }));
}

function templateTexts(activity: Activity): TextField[] {
  switch (activity.type) {
    case 'listen-and-pick':
      return [
        ...numberedLabels(activity.choices, 'choices', 'editor.choice.choiceNumber'),
        {
          field: 'targetCaption',
          labelKey: 'editor.choice.targetCaption',
          value: activity.targetCaption,
        },
      ];
    case 'tap-choice':
      return numberedLabels(activity.choices, 'choices', 'editor.choice.choiceNumber');
    case 'count-objects':
      return [
        {
          field: 'object.label',
          labelKey: 'editor.count.objectLabel',
          value: activity.object.label,
        },
      ];
    case 'drag-match':
      return activity.pairs.flatMap((pair, index) => [
        {
          field: `pairs.${index}.item.label`,
          labelKey: 'editor.pairs.itemLabel',
          number: index + 1,
          value: pair.item.label,
        },
        {
          field: `pairs.${index}.target.label`,
          labelKey: 'editor.pairs.targetLabel',
          number: index + 1,
          value: pair.target.label,
        },
      ]);
    case 'sequence':
      return numberedLabels(activity.items, 'items', 'editor.sequence.position');
  }
}

function activityTexts(activity: Activity): TextField[] {
  const { prompt, hint, feedback } = activity;
  return [
    { field: 'prompt', labelKey: 'editor.fields.prompt', value: prompt },
    // The hint is optional: it only counts once somebody started it.
    ...(hint ? [{ field: 'hint', labelKey: 'editor.fields.hint', value: hint }] : []),
    { field: 'feedback.correct', labelKey: 'editor.fields.correct', value: feedback?.correct },
    { field: 'feedback.retry', labelKey: 'editor.fields.retry', value: feedback?.retry },
    ...templateTexts(activity),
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
    const text: Partial<LocalizedText> = value ?? {};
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
  const key = CUSTOM_SCHEMA_TEXTS[message];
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
    ...(draft.activities ?? []).flatMap(readMissingTexts),
  ];
  // "prompt.en is empty" from the schema is the same problem as "Prompt: English is missing".
  const isAlreadyListed = (path: string) =>
    texts.some((check) => check.path === path || check.path.startsWith(`${path}.`));
  const others = schemaChecks(draft).filter(
    (check) => !('schemaText' in check.text) || !isAlreadyListed(check.path),
  );
  return [...texts, ...others].sort(
    (first, second) => (first.activityIndex ?? -1) - (second.activityIndex ?? -1),
  );
}
