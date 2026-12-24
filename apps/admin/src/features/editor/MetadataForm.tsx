import { taughtLanguage } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import type { CurriculumTag } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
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
import { LocalizedTextField } from './LocalizedTextField';

const FRAMEWORKS: CurriculumTag['framework'][] = ['cambridge-yle', 'vn-gdpt-2018'];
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
  const curriculum = draft.curriculum ?? [];

  function updateTag(index: number, patch: Partial<CurriculumTag>) {
    const next = curriculum.map((tag, position) =>
      position === index ? { ...tag, ...patch } : tag,
    );
    onChange(setCurriculumTags(draft, next));
  }

  function removeTag(index: number) {
    onChange(
      setCurriculumTags(
        draft,
        curriculum.filter((_, position) => position !== index),
      ),
    );
  }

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

      <fieldset className="flex flex-col gap-3">
        <legend className="font-bold">{t('editor.fields.curriculum')}</legend>
        {curriculum.map((tag, index) => (
          <div key={index} className="flex flex-wrap items-end gap-3">
            <label className="flex flex-1 basis-48 flex-col gap-1">
              {t('editor.fields.framework')}
              <select
                className={INPUT_CLASSES}
                value={tag.framework}
                disabled={readOnly}
                onChange={(event) =>
                  updateTag(index, {
                    framework: event.target.value as CurriculumTag['framework'],
                  })
                }
              >
                {FRAMEWORKS.map((framework) => (
                  <option key={framework} value={framework}>
                    {t(`editor.frameworks.${framework}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-1 basis-48 flex-col gap-1">
              {t('editor.fields.code')}
              <input
                type="text"
                data-field={`curriculum.${index}.code`}
                className={INPUT_CLASSES}
                value={tag.code}
                disabled={readOnly}
                onChange={(event) => updateTag(index, { code: event.target.value })}
              />
            </label>
            {readOnly ? null : (
              <Button size="compact" variant="ghost" onClick={() => removeTag(index)}>
                {t('editor.fields.removeTag')}
              </Button>
            )}
          </div>
        ))}
        {readOnly ? null : (
          <div>
            <Button
              size="compact"
              variant="secondary"
              onClick={() =>
                onChange(
                  setCurriculumTags(draft, [
                    ...curriculum,
                    { framework: 'cambridge-yle', code: '' },
                  ]),
                )
              }
            >
              {t('editor.fields.addTag')}
            </Button>
          </div>
        )}
      </fieldset>
    </section>
  );
}
