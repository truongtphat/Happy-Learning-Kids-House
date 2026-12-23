import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ChildProfile } from '../children-api';
import { Panel } from '../shared/Panel';
import type { LearningPath } from './paths-api';

type PathCardProps = {
  path: LearningPath;
  children: ChildProfile[];
  /** The path a child has now, this one or another. */
  pathOf: (childId: string) => LearningPath | undefined;
  busy: boolean;
  onGive: (childId: string, pathId: string | null) => void;
  onEdit: () => void;
  onDelete: () => void;
};

type Question = { kind: 'delete' } | { kind: 'replace'; child: ChildProfile; current: string };

export function PathCard({
  path,
  children,
  pathOf,
  busy,
  onGive,
  onEdit,
  onDelete,
}: PathCardProps) {
  const { t } = useTranslation();
  const [question, setQuestion] = useState<Question>();

  function toggle(child: ChildProfile) {
    const current = pathOf(child.id);
    if (current?.id === path.id) onGive(child.id, null);
    else if (current) setQuestion({ kind: 'replace', child, current: current.title });
    else onGive(child.id, path.id);
  }

  function confirm() {
    if (question?.kind === 'replace') onGive(question.child.id, path.id);
    if (question?.kind === 'delete') onDelete();
    setQuestion(undefined);
  }

  return (
    <Panel>
      <div>
        <h3 className="break-words font-heading text-2xl font-semibold leading-tight">
          {path.title}
        </h3>
        <p className="text-ink-soft">{t('paths.count', { count: path.lessonIds.length })}</p>
      </div>
      {children.length > 0 ? (
        <fieldset disabled={busy} className="flex flex-col">
          <legend className="mb-1">{t('paths.giveTitle')}</legend>
          {children.map((child) => (
            <label
              key={child.id}
              className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-xl"
            >
              <span className="min-w-0 break-words">{child.nickname}</span>
              <input
                type="checkbox"
                role="switch"
                className="peer sr-only"
                checked={pathOf(child.id)?.id === path.id}
                onChange={() => toggle(child)}
              />
              <span
                aria-hidden="true"
                className="flex h-8 w-14 shrink-0 items-center rounded-full border-2 border-ink-soft bg-surface-muted px-0.5 before:size-6 before:rounded-full before:bg-ink-soft before:transition-transform peer-checked:border-primary peer-checked:bg-primary peer-checked:before:translate-x-6 peer-checked:before:bg-card peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary motion-reduce:before:transition-none"
              />
            </label>
          ))}
        </fieldset>
      ) : null}
      {question ? (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl bg-surface-muted p-4">
          <p>
            {question.kind === 'delete'
              ? t('paths.deleteQuestion', { name: path.title })
              : t('paths.replace', { nickname: question.child.nickname, name: question.current })}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={confirm}>
              {question.kind === 'delete' ? t('children.deleteYes') : t('children.save')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setQuestion(undefined)}>
              {t('children.cancel')}
            </Button>
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button
          size="sm"
          variant="ghost"
          aria-label={`${t('children.edit')}: ${path.title}`}
          disabled={busy}
          onClick={onEdit}
        >
          {t('children.edit')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          aria-label={`${t('children.delete')}: ${path.title}`}
          disabled={busy}
          onClick={() => setQuestion({ kind: 'delete' })}
        >
          {t('children.delete')}
        </Button>
      </div>
    </Panel>
  );
}
