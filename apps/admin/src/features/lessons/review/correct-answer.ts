import type { Language } from '@dreamylearn/language';
import type { Activity, ActivityOf, ActivityType, ItemLabel } from '@dreamylearn/lesson-schema';

type Answer = (language: Language) => string[];

const inLanguage = (label: ItemLabel, language: Language): string =>
  typeof label === 'string' ? label : (label[language] ?? label.en);

const rightChoices =
  ({ choices }: { choices: { label: ItemLabel; correct?: boolean }[] }): Answer =>
  (language) =>
    choices.filter(({ correct }) => correct).map(({ label }) => inLanguage(label, language));

const ANSWERS: { [T in ActivityType]: (activity: ActivityOf<T>) => Answer } = {
  'listen-and-pick': rightChoices,
  'tap-choice': rightChoices,
  'multi-choice': rightChoices,
  'count-objects':
    ({ count }) =>
    () => [String(count)],
  sequence:
    ({ items }) =>
    (language) => [items.map(({ label }) => inLanguage(label, language)).join(' → ')],
  'drag-match':
    ({ pairs }) =>
    (language) =>
      pairs.map(
        ({ item, target }) =>
          `${inLanguage(item.label, language)} → ${inLanguage(target.label, language)}`,
      ),
  'sort-groups':
    ({ groups, items }) =>
    (language) =>
      groups.map(({ id, label }) => {
        const members = items.filter(({ group }) => group === id);
        const names = members.map((item) => inLanguage(item.label, language)).join(', ');
        return `${inLanguage(label, language)}: ${names}`;
      }),
  'fill-blank':
    ({ blanks }) =>
    (language) =>
      blanks.map(({ answer }) => inLanguage(answer, language)),
  'short-answer':
    ({ accepted }) =>
    (language) =>
      accepted ? (accepted[language] ?? accepted.en) : [],
};

/** What counts as right, as the child would see it. Empty: any answer in own words. */
export function correctAnswer(activity: Activity, language: Language): string[] {
  // Safe: the entry belongs to the type of this activity.
  const answer = ANSWERS[activity.type] as (activity: Activity) => Answer;
  return answer(activity)(language);
}
