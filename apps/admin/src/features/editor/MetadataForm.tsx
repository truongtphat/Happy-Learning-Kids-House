import type { CurriculumTag } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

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
      <h2 id="editor-metadata-heading" className="font-heading text-2xl">
        {t('editor.metadata.title')}
      </h2>

      <LocalizedTextField
        label={t('editor.fields.objective')}
        value={draft.objective}
        readOnly={readOnly}
        onChange={(objective) => onChange(setObjective(draft, objective))}
      />

      <label className="flex flex-col gap-1 text-base">
        {t('editor.fields.minutes')}
        <input
          type="number"
          min={1}
          max={15}
          className="max-w-40 rounded-md border border-border p-2 text-base"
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
        <label className="flex flex-col gap-1 text-base">
          {t('editor.fields.stars')}
          <select
            className="rounded-md border border-border p-2 text-base"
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
        <label className="flex flex-col gap-1 text-base">
          {t('editor.fields.xp')}
          <input
            type="number"
            min={0}
            className="max-w-40 rounded-md border border-border p-2 text-base"
            value={draft.rewards?.xp ?? 0}
            disabled={readOnly}
            onChange={(event) => onChange(setRewards(draft, { xp: Number(event.target.value) }))}
          />
        </label>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-base font-semibold">{t('editor.fields.curriculum')}</legend>
        {curriculum.map((tag, index) => (
          <div key={index} className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-base">
              {t('editor.fields.framework')}
              <select
                className="rounded-md border border-border p-2 text-base"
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
            <label className="flex flex-col gap-1 text-base">
              {t('editor.fields.code')}
              <input
                type="text"
                className="rounded-md border border-border p-2 text-base"
                value={tag.code}
                disabled={readOnly}
                onChange={(event) => updateTag(index, { code: event.target.value })}
              />
            </label>
            {readOnly ? null : (
              <Button variant="ghost" onClick={() => removeTag(index)}>
                {t('editor.fields.removeTag')}
              </Button>
            )}
          </div>
        ))}
        {readOnly ? null : (
          <div>
            <Button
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
