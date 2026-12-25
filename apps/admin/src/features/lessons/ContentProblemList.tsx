import { useTranslation } from 'react-i18next';

import type { ContentProblem } from '../session/staff-call';

const PLACE_OF_ACTIVITY = /^activities\.(\d+)(?:\.|$)/;

/** What the server found, each with its place in the lesson. */
export function ContentProblemList({ problems }: { problems: readonly ContentProblem[] }) {
  const { t } = useTranslation();
  if (problems.length === 0) return null;

  function placeOf(path: string): string {
    const index = PLACE_OF_ACTIVITY.exec(path)?.[1];
    if (index === undefined) return t('editor.metadata.title');
    return t('editor.activities.item', { number: Number(index) + 1 });
  }

  return (
    <ul className="list-disc pl-5">
      {problems.map(({ code, path, text }) => (
        <li key={`${code} ${path}`} className="break-words">
          {placeOf(path)} · {t(`lessons.problems.${code}`, { defaultValue: `${text} (${path})` })}
        </li>
      ))}
    </ul>
  );
}
