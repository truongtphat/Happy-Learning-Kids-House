import { Button } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { getActiveChildId } from '../progress/active-child';
import { clearChildLocalData } from '../progress/clear-account-data';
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

type ChildrenMode =
  | { kind: 'list' }
  | { kind: 'add' }
  | { kind: 'edit'; child: ChildProfile }
  | { kind: 'confirmDelete'; child: ChildProfile }
  | { kind: 'setPin'; child: ChildProfile };

type ChildrenScreenProps = { onPlay: (childId: string) => void };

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
      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-2xl">
          {mode.kind === 'add' ? t('children.add') : t('children.edit')}
        </h2>
        <ChildForm
          child={mode.kind === 'edit' ? mode.child : undefined}
          onSaved={() => void reload()}
          onCancel={() => setMode({ kind: 'list' })}
        />
      </section>
    );
  }

  if (mode.kind === 'setPin') {
    return (
      <PicturePin
        title={t('pin.setTitle')}
        onConfirm={(pictures: PictureId[]) => {
          void setChildPin(mode.child.id, pictures).then(() => reload());
        }}
      />
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <h2 className="font-heading text-2xl md:text-3xl">{t('children.title')}</h2>
      {loadError ? (
        <p role="alert" className="text-retry">
          {t(loadError)}
        </p>
      ) : null}
      {children && children.length === 0 ? <p className="text-lg">{t('children.empty')}</p> : null}
      <ul className="flex flex-col gap-4">
        {(children ?? []).map((child) => (
          <li key={child.id} className="flex flex-col gap-3 rounded-lg border border-border p-4">
            <p className="text-xl">
              <span aria-hidden="true">{AVATAR_EMOJI[child.avatarId as AvatarId] ?? '🙂'}</span>{' '}
              {child.nickname}
              {child.id === activeChildId ? (
                <span className="ml-2 text-base text-ink-soft">{t('children.active')}</span>
              ) : null}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="md" onClick={() => onPlay(child.id)}>
                {t('children.playAs', { nickname: child.nickname })}
              </Button>
              <Button variant="secondary" onClick={() => setMode({ kind: 'edit', child })}>
                {t('children.edit')}
              </Button>
              {child.hasPin ? (
                <Button
                  variant="secondary"
                  onClick={() => void clearChildPin(child.id).then(reload)}
                >
                  {t('children.removePin')}
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => setMode({ kind: 'setPin', child })}>
                  {t('children.setPin')}
                </Button>
              )}
              <Button variant="ghost" onClick={() => setMode({ kind: 'confirmDelete', child })}>
                {t('children.delete')}
              </Button>
            </div>
            {mode.kind === 'confirmDelete' && mode.child.id === child.id ? (
              <div className="flex flex-col gap-2 rounded-md bg-surface-muted p-3">
                <p>{t('children.deleteConfirm', { nickname: child.nickname })}</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => void removeChild(child.id)}>
                    {t('children.deleteYes')}
                  </Button>
                  <Button variant="ghost" onClick={() => setMode({ kind: 'list' })}>
                    {t('children.cancel')}
                  </Button>
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {children && children.length >= MAX_CHILDREN ? (
        <p className="text-lg">{t('children.limit')}</p>
      ) : (
        <Button onClick={() => setMode({ kind: 'add' })}>{t('children.add')}</Button>
      )}
    </section>
  );
}
