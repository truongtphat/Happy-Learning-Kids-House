import { taughtLanguage } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { useTranslation } from 'react-i18next';

import { languageName } from '../../shared/i18n/language-name';
import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import {
  type LessonDraft,
  setCurriculumTags,
  setMinutes,
  setObjective,
  setRewards,
} from './draft-ops';
import { GoalPicker } from './GoalPicker';
import { LocalizedTextField } from './LocalizedTextField';

const STAR_OPTIONS = [1, 2, 3];

interface MetadataFormProps {
  draft: LessonDraft;
  onChange: (draft: LessonDraft) => void;
  readOnly: boolean;
}

export function MetadataForm({ draft, onChange, readOnly }: MetadataFormProps) {
  const { t } = useTranslation();
  const interfaceLanguage = useLanguage();
  const taught = taughtLanguage(draft.island ?? '', draft.contentLanguage);

  return (
    <section aria-labelledby="editor-metadata-heading" className="flex flex-col gap-4">
      <h2 id="editor-metadata-heading" className="font-heading text-xl font-semibold">
        {t('editor.metadata.title')}
      </h2>

      {taught ? (
        <p>
          {t('lessons.teaches')}: <strong>{languageName(taught, interfaceLanguage)}</strong>
        </p>
      ) : null}

      <LocalizedTextField
        field="objective"
        label={t('editor.fields.objective')}
        value={draft.objective}
        readOnly={readOnly}
        onChange={(objective) => onChange(setObjective(draft, objective))}
      />

      <label className="flex max-w-40 flex-col gap-1">
        {t('editor.fields.minutes')}
        <input
          type="number"
          min={1}
          max={15}
          data-field="estimatedMinutes"
          className={INPUT_CLASSES}
          value={draft.estimatedMinutes ?? ''}
          disabled={readOnly}
          onChange={(event) =>
            onChange(
              setMinutes(draft, event.target.value === '' ? undefined : Number(event.target.value)),
            )
          }
        />
      </label>

      <div className="flex flex-wrap gap-4">
        <label className="flex max-w-40 flex-col gap-1">
          {t('editor.fields.stars')}
          <select
            className={INPUT_CLASSES}
            value={draft.rewards?.stars ?? 1}
            disabled={readOnly}
            onChange={(event) => onChange(setRewards(draft, { stars: Number(event.target.value) }))}
          >
            {STAR_OPTIONS.map((stars) => (
              <option key={stars} value={stars}>
                {stars}
              </option>
            ))}
          </select>
        </label>
        <label className="flex max-w-40 flex-col gap-1">
          {t('editor.fields.xp')}
          <input
            type="number"
            min={0}
            className={INPUT_CLASSES}
            value={draft.rewards?.xp ?? 0}
            disabled={readOnly}
            onChange={(event) => onChange(setRewards(draft, { xp: Number(event.target.value) }))}
          />
        </label>
      </div>

      <GoalPicker
        draft={draft}
        readOnly={readOnly}
        onChange={(goals) => onChange(setCurriculumTags(draft, goals))}
      />
    </section>
  );
}
