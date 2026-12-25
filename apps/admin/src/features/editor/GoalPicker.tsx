import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import type { CurriculumTag } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../shared/api/use-loadable';
import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { Notice } from '../../shared/ui/Notice';
import type { LessonDraft } from './draft-ops';
import { type Goal, goalsFor, isGoal, toTag } from './goals';
import { loadGoals } from './goals-api';

type GoalPickerProps = {
  draft: LessonDraft;
  onChange: (goals: CurriculumTag[]) => void;
  readOnly: boolean;
};

export function GoalPicker({ draft, onChange, readOnly }: GoalPickerProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [state] = useLoadable(loadGoals);
  const chosen = draft.curriculum ?? [];
  const known = state.status === 'ready' ? state.data : [];
  const free = goalsFor(draft, known).filter((goal) => !chosen.some((tag) => isGoal(tag, goal)));

  const nameOf = (goal: Goal) => (goal.name ? localize(goal.name, language) : goal.code);

  function nameOfTag(tag: CurriculumTag): string {
    const goal = known.find((candidate) => isGoal(tag, candidate));
    return goal ? nameOf(goal) : tag.code || t('editor.fields.noGoal');
  }

  function add(code: string) {
    const goal = free.find((candidate) => candidate.code === code);
    // An empty entry is left over from the time when codes were typed.
    if (goal) onChange([...chosen.filter((tag) => tag.code !== ''), toTag(goal)]);
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 font-bold">{t('editor.fields.goals')}</legend>
      {chosen.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {chosen.map((tag, index) => (
            <li
              key={`${tag.framework} ${tag.code} ${index}`}
              className="flex items-center justify-between gap-3 border-b border-border pb-2"
            >
              <span className="min-w-0 break-words">{nameOfTag(tag)}</span>
              {readOnly ? null : (
                <Button
                  size="compact"
                  variant="ghost"
                  aria-label={t('editor.fields.removeGoal', { name: nameOfTag(tag) })}
                  onClick={() => onChange(chosen.filter((_, position) => position !== index))}
                >
                  {t('editor.fields.remove')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {readOnly ? null : (
        <label className="flex flex-col gap-1">
          {t('editor.fields.addGoal')}
          <select
            data-field="curriculum"
            className={INPUT_CLASSES}
            value=""
            disabled={free.length === 0}
            onChange={(event) => add(event.target.value)}
          >
            <option value="">{t('editor.fields.chooseGoal')}</option>
            {free.map((goal) => (
              <option key={`${goal.framework} ${goal.code}`} value={goal.code}>
                {nameOf(goal)}
              </option>
            ))}
          </select>
        </label>
      )}
    </fieldset>
  );
}
