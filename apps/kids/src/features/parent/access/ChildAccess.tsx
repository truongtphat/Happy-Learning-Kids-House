import { Button } from '@dreamylearn/ui';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { endsSoon } from '../../access/access-state';
import { type AccessPass, endPass, getPass } from './access-api';
import { PassForm } from './PassForm';

const DevicesPanel = lazy(() =>
  import('./DevicesPanel').then((module) => ({ default: module.DevicesPanel })),
);

type ChildAccessProps = {
  child: { id: string; nickname: string };
  onPlay: () => void;
};

type OpenPanel = 'none' | 'pass' | 'devices';

/** One child's access: until when they may play, and on which devices. */
export function ChildAccess({ child, onPlay }: ChildAccessProps) {
  const { t, i18n } = useTranslation();
  const [pass, setPass] = useState<AccessPass>();
  const [errorKey, setErrorKey] = useState<string>();
  const [panel, setPanel] = useState<OpenPanel>('none');

  useEffect(() => {
    let mounted = true;
    void getPass(child.id).then((result) => {
      if (!mounted) return;
      if (result.ok) setPass(result.data);
      else setErrorKey(result.errorKey);
    });
    return () => {
      mounted = false;
    };
  }, [child.id]);

  async function endNow() {
    const result = await endPass(child.id);
    setErrorKey(result.ok ? undefined : result.errorKey);
    if (result.ok) setPass({ endsAt: null, active: false, renewedOnDevice: false });
  }

  function toggle(next: OpenPanel) {
    setPanel((current) => (current === next ? 'none' : next));
  }

  const nickname = child.nickname;
  const endsAt = pass?.active && pass.endsAt ? pass.endsAt : undefined;
  const lastDay = endsAt
    ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long' }).format(new Date(endsAt))
    : undefined;

  return (
    <div className="flex flex-col gap-3">
      {errorKey ? (
        <p role="alert" className="text-retry">
          {t(errorKey)}
        </p>
      ) : null}
      {pass ? (
        <>
          <p>{lastDay ? t('access.openUntil', { date: lastDay }) : t('access.closed')}</p>
          {endsAt && endsSoon(endsAt, new Date()) ? (
            <p className="rounded-md bg-surface-muted p-3">{t('access.endsSoon')}</p>
          ) : null}
          {endsAt && pass.renewedOnDevice ? (
            <p className="text-ink-soft">{t('access.renewedOnDevice')}</p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            {endsAt ? (
              <>
                <Button onClick={onPlay}>{t('children.playAs', { nickname })}</Button>
                <Button variant="secondary" onClick={() => toggle('pass')}>
                  {t('access.change')}
                </Button>
              </>
            ) : (
              <Button onClick={() => toggle('pass')}>{t('access.openFor', { nickname })}</Button>
            )}
            <Button variant="secondary" onClick={() => toggle('devices')}>
              {t('access.devices')}
            </Button>
            {endsAt ? (
              <Button variant="ghost" onClick={() => void endNow()}>
                {t('access.endNow')}
              </Button>
            ) : null}
          </div>
        </>
      ) : null}
      {panel === 'pass' ? (
        <PassForm
          childId={child.id}
          onOpened={(opened) => {
            setPass(opened);
            setErrorKey(undefined);
            setPanel('none');
          }}
        />
      ) : null}
      {panel === 'devices' ? (
        <Suspense fallback={<p>{t('account.loading')}</p>}>
          <DevicesPanel childId={child.id} />
        </Suspense>
      ) : null}
    </div>
  );
}
