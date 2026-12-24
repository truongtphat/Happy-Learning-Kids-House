import { Button } from '@dreamylearn/ui';
import { type FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';

import { ADULT_CODE_INPUT } from '../../shared/ui/adult-input';
import { DrawingsWarning } from '../../shared/ui/DrawingsWarning';
import { PanelScreen } from '../../shared/ui/PanelScreen';
import { countDrawings } from '../progress/count-drawings';
import { getLinkedChildId } from './access-store';
import { linkDevice } from './link-device';

/** Of the child this device is open for now. */
async function countDrawingsHere(): Promise<number> {
  const childId = await getLinkedChildId().catch(() => undefined);
  return childId ? countDrawings({ childId }) : 0;
}

/** Opens this device for one child with the code from the adult's device. */
export function OpenDeviceScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { hash } = useLocation();
  // The code stays after `#`, which browsers never send to a server, and leaves the address bar at once.
  const [code, setCode] = useState(() => hash.slice(1));
  const [errorKey, setErrorKey] = useState<string>();
  const [linking, setLinking] = useState(false);

  useEffect(() => {
    if (hash) navigate('/open', { replace: true });
  }, [hash, navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLinking(true);
    setErrorKey(undefined);
    try {
      const result = await linkDevice(code.trim());
      if (result.ok) navigate('/map', { replace: true });
      else setErrorKey(result.errorKey);
    } catch {
      setErrorKey('access.errors.storage');
    } finally {
      setLinking(false);
    }
  }

  return (
    <PanelScreen title={t('open.title')} backLabel={t('nav.back')} onBack={() => navigate('/')}>
      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
        <p className="text-lg">{t('open.message')}</p>
        <label className="flex flex-col gap-2 text-lg">
          {t('open.code')}
          <input
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className={ADULT_CODE_INPUT}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </label>
        {errorKey ? (
          <p role="alert" className="text-lg text-retry">
            {t(errorKey)}
          </p>
        ) : null}
        <DrawingsWarning count={countDrawingsHere} textKey="open.drawings" />
        <Button type="submit" size="lg" disabled={linking || code.trim() === ''}>
          {t('open.submit')}
        </Button>
      </form>
    </PanelScreen>
  );
}
