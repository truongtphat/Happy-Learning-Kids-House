import { useTranslation } from 'react-i18next';

import type { Change, LessonChanges } from './lesson-diff';
import { useFieldName } from './use-field-name';

export function LessonChangeList({ changes }: { changes: LessonChanges }) {
  const { t } = useTranslation();
  const { lesson, activities } = changes;
  if (lesson.length + activities.length === 0) return <p>{t('review.noChanges')}</p>;

  return (
    <ul className="flex flex-col gap-3">
      {lesson.length > 0 ? (
        <li>
          <p className="font-bold">{t('editor.metadata.title')}</p>
          <ValueChanges changes={lesson} />
        </li>
      ) : null}
      {activities.map(({ id, number, kind, changes: values }) => (
        <li key={`${kind} ${id}`}>
          <p className="font-bold">
            {t('editor.activities.item', { number })}: {t(`review.kinds.${kind}`)}
          </p>
          <ValueChanges changes={values} />
        </li>
      ))}
    </ul>
  );
}

function ValueChanges({ changes }: { changes: Change[] }) {
  const { t } = useTranslation();
  const fieldName = useFieldName();
  if (changes.length === 0) return null;
  return (
    <ul className="list-disc pl-5">
      {changes.map(({ path, before, after }) => (
        <li key={path} className="break-words">
          <span className="text-ink-soft">{fieldName(path)}:</span>{' '}
          {before === undefined ? null : (
            <>
              <span className="sr-only">{t('review.before')} </span>
              <del>{before}</del>{' '}
            </>
          )}
          {after === undefined ? null : (
            <>
              <span className="sr-only">{t('review.after')} </span>
              <ins className="font-bold no-underline">{after}</ins>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
