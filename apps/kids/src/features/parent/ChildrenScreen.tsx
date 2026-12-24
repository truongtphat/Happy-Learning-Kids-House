import { Button } from '@dreamylearn/ui';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { DrawingsWarning } from '../../shared/ui/DrawingsWarning';
import { getActiveChildId } from '../progress/active-child';
import { clearChildLocalData } from '../progress/clear-account-data';
import { countDrawings } from '../progress/count-drawings';
import { ChildAccess } from './access/ChildAccess';
import { AVATAR_EMOJI, type AvatarId, MAX_CHILDREN, type PictureId } from './avatars';
import { ChildForm } from './ChildForm';
import {
  type CallResult,
  type ChildProfile,
  clearChildPin,
  deleteChild,
  listChildren,
  setChildPin,
} from './children-api';
import { PicturePin } from './PicturePin';
import { Panel } from './shared/Panel';

type ChildrenMode =
  | { kind: 'list' }
  | { kind: 'add' }
  | { kind: 'edit'; child: ChildProfile }
  | { kind: 'confirmDelete'; child: ChildProfile }
  | { kind: 'setPin'; child: ChildProfile };

type ChildrenScreenProps = { onPlay: (childId: string) => void };

function ChildDrawingsWarning({ childId }: { childId: string }) {
  return <DrawingsWarning count={useCallback(() => countDrawings({ childId }), [childId])} />;
}

export function ChildrenScreen({ onPlay }: ChildrenScreenProps) {
  const { t } = useTranslation();
  const [children, setChildren] = useState<ChildProfile[]>();
  const [activeChildId, setActiveChildId] = useState<string>();
  const [loadError, setLoadError] = useState<string>();
  const [mode, setMode] = useState<ChildrenMode>({ kind: 'list' });

  function applyChildrenResult(result: CallResult<ChildProfile[]>) {
    if (result.ok) {
      setChildren(result.data);
      setLoadError(undefined);
    } else {
      setLoadError(result.errorKey);
    }
  }

  async function reload() {
    applyChildrenResult(await listChildren());
    setActiveChildId(await getActiveChildId());
    setMode({ kind: 'list' });
  }

  async function removeChild(childId: string) {
    const result = await deleteChild(childId);
    if (result.ok) {
      try {
        await clearChildLocalData(childId);
      } catch {
        // The child is already gone on the server; a local storage error must not hide that.
      }
    }
    await reload();
  }

  useEffect(() => {
    void listChildren().then(applyChildrenResult);
    void getActiveChildId().then(setActiveChildId);
  }, []);

  if (mode.kind === 'add' || mode.kind === 'edit') {
    return (
      <Panel
        title={mode.kind === 'add' ? t('children.add') : t('children.edit')}
        className="w-full max-w-xl"
      >
        <ChildForm
          child={mode.kind === 'edit' ? mode.child : undefined}
          onSaved={() => void reload()}
          onCancel={() => setMode({ kind: 'list' })}
        />
      </Panel>
    );
  }

  if (mode.kind === 'setPin') {
    return (
      <div className="max-w-3xl">
        <PicturePin
          title={t('pin.setTitle')}
          onConfirm={(pictures: PictureId[]) => {
            void setChildPin(mode.child.id, pictures).then(() => reload());
          }}
        />
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <h2 className="font-heading text-2xl font-semibold md:text-3xl">{t('children.title')}</h2>
      {loadError ? (
        <p role="alert" className="text-retry">
          {t(loadError)}
        </p>
      ) : null}
      {children && children.length === 0 ? <p>{t('children.empty')}</p> : null}
      <ul className="grid items-start gap-5 min-[900px]:grid-cols-2">
        {(children ?? []).map((child) => (
          <li key={child.id}>
            <Panel>
              <div className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="grid size-16 shrink-0 place-items-center rounded-full bg-primary-soft text-4xl leading-none"
                >
                  {AVATAR_EMOJI[child.avatarId as AvatarId] ?? '🙂'}
                </span>
                <div className="min-w-0">
                  <h3 className="break-words font-heading text-2xl font-semibold leading-tight">
                    {child.nickname}
                  </h3>
                  {child.id === activeChildId ? (
                    <p className="text-base text-ink-soft">{t('children.active')}</p>
                  ) : null}
                </div>
              </div>
              <ChildAccess child={child} onPlay={() => onPlay(child.id)} />
              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                <Button size="sm" variant="ghost" onClick={() => setMode({ kind: 'edit', child })}>
                  {t('children.edit')}
                </Button>
                {child.hasPin ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void clearChildPin(child.id).then(reload)}
                  >
                    {t('children.removePin')}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setMode({ kind: 'setPin', child })}
                  >
                    {t('children.setPin')}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setMode({ kind: 'confirmDelete', child })}
                >
                  {t('children.delete')}
                </Button>
              </div>
              {mode.kind === 'confirmDelete' && mode.child.id === child.id ? (
                <div className="flex flex-col gap-3 rounded-2xl bg-surface-muted p-4">
                  <p>{t('children.deleteConfirm', { nickname: child.nickname })}</p>
                  <ChildDrawingsWarning childId={child.id} />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void removeChild(child.id)}
                    >
                      {t('children.deleteYes')}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setMode({ kind: 'list' })}>
                      {t('children.cancel')}
                    </Button>
                  </div>
                </div>
              ) : null}
            </Panel>
          </li>
        ))}
      </ul>
      {children && children.length >= MAX_CHILDREN ? (
        <p>{t('children.limit')}</p>
      ) : (
        <Button
          size="sm"
          variant={children?.length ? 'secondary' : 'primary'}
          className="self-start"
          onClick={() => setMode({ kind: 'add' })}
        >
          {t('children.add')}
        </Button>
      )}
    </section>
  );
}
