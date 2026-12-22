import { Button, Icon } from '@dreamylearn/ui';
import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { endPass } from './access-api';
import { PassForm } from './PassForm';
import { PassStatus } from './PassStatus';
import { openPassEnd, useChildPass } from './use-child-pass';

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
  const { t } = useTranslation();
  const { pass, setPass, errorKey, setErrorKey } = useChildPass(child.id);
  const [panel, setPanel] = useState<OpenPanel>('none');

  async function endNow() {
    const result = await endPass(child.id);
    setErrorKey(result.ok ? undefined : result.errorKey);
    if (result.ok) setPass({ endsAt: null, active: false, renewedOnDevice: false });
  }

  function toggle(next: OpenPanel) {
    setPanel((current) => (current === next ? 'none' : next));
  }

  const nickname = child.nickname;
  const endsAt = openPassEnd(pass);

  return (
    <div className="flex flex-col gap-4">
      {errorKey ? (
        <p role="alert" className="text-retry">
          {t(errorKey)}
        </p>
      ) : null}
      {pass ? (
        <>
          <PassStatus pass={pass} />
          <div className="flex flex-wrap gap-2">
            {endsAt ? (
              <>
                <Button size="sm" icon={<Icon name="play" />} onClick={onPlay}>
                  {t('children.playAs', { nickname })}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => toggle('pass')}>
                  {t('access.change')}
                </Button>
              </>
            ) : (
              <Button size="sm" onClick={() => toggle('pass')}>
                {t('access.openFor', { nickname })}
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => toggle('devices')}>
              {t('access.devices')}
            </Button>
            {endsAt ? (
              <Button size="sm" variant="ghost" onClick={() => void endNow()}>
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
