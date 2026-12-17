import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { useLessons } from './lesson-hooks';
import { pickTitle } from './lesson-title';
import { StatusBadge } from './StatusBadge';

export function LessonListScreen() {
  const { t, i18n } = useTranslation();
  const [state] = useLessons();

  if (state.status === 'loading') return <p role="status">{t('lessons.loading')}</p>;
  if (state.status === 'failed')
    return (
      <p role="alert" className="text-retry">
        {t(state.errorKey)}
      </p>
    );
  if (state.data.length === 0) return <p className="text-ink-soft">{t('lessons.empty')}</p>;

  return (
    <section className="flex flex-col gap-4">
      <h1 className="font-heading text-3xl">{t('lessons.title')}</h1>
      <table className="w-full border-collapse text-left text-base">
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="p-2">
              {t('lessons.columns.title')}
            </th>
            <th scope="col" className="p-2">
              {t('lessons.columns.level')}
            </th>
            <th scope="col" className="p-2">
              {t('lessons.columns.published')}
            </th>
            <th scope="col" className="p-2">
              {t('lessons.columns.latest')}
            </th>
          </tr>
        </thead>
        <tbody>
          {state.data.map((lesson) => (
            <tr key={lesson.id} className="border-b border-border">
              <td className="p-2">
                <Link className="underline" to={`/lessons/${lesson.id}`}>
                  {pickTitle(lesson.title, i18n.language)}
                </Link>
              </td>
              <td className="p-2">{lesson.levelId}</td>
              <td className="p-2">{lesson.currentPublishedVersion ?? t('lessons.notPublished')}</td>
              <td className="p-2">
                {lesson.latestStatus ? (
                  <StatusBadge status={lesson.latestStatus} />
                ) : (
                  t('lessons.noVersions')
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
