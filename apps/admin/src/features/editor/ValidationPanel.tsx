import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import type { ValidationIssue } from './use-validation';

interface ValidationPanelProps {
  issues: ValidationIssue[];
  onGoTo?: (activityIndex: number) => void;
}

export function ValidationPanel({ issues, onGoTo }: ValidationPanelProps) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="editor-validation-heading" className="flex flex-col gap-3">
      <h2 id="editor-validation-heading" className="font-heading text-2xl">
        {t('editor.validation.title')}
      </h2>
      {issues.length === 0 ? (
        <p role="status" className="text-base">
          {t('editor.validation.ok')}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {issues.map((issue) => (
            <li
              key={`${issue.path}-${issue.message}`}
              className="flex flex-wrap items-center gap-3 text-base"
            >
              <span className="text-retry">
                <code>{issue.path || '/'}</code>: {issue.message}
              </span>
              {onGoTo && issue.activityIndex !== undefined ? (
                <Button variant="ghost" onClick={() => onGoTo(issue.activityIndex as number)}>
                  {t('editor.validation.goTo', { number: issue.activityIndex + 1 })}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
