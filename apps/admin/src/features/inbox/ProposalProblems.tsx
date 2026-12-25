import { useTranslation } from 'react-i18next';

import { Notice } from '../../shared/ui/Notice';
import type { ContentProblem } from '../session/staff-call';

/** Why it cannot be accepted now, for example because the library is full. */
export function ProposalProblems({ problems }: { problems: readonly ContentProblem[] }) {
  const { t } = useTranslation();
  if (problems.length === 0) return null;
  return (
    <Notice tone="warning">
      <p>{t('inbox.cannotAccept')}</p>
      <ul className="list-disc pl-5">
        {problems.map(({ code, path, text }) => (
          <li key={`${code} ${path}`} className="break-words">
            {t(`inbox.problems.${code}`, { defaultValue: path ? `${text} (${path})` : text })}
          </li>
        ))}
      </ul>
    </Notice>
  );
}
