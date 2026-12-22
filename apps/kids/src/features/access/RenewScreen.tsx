import { Button, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { type FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { toLocalDate } from '../../shared/date/local-date';
import { getActiveChildId } from '../progress/active-child';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { MAX_RENEWAL_DAYS, type PassChoice, passEnd, PIN_LENGTH } from './access-state';
import { getStoredAccess, renewOnDevice } from './access-store';
import { checkGrownUpPin, type PinCheck } from './grown-up-pin';
import { PassLengthPicker } from './PassLengthPicker';

type RenewTarget = { childId: string; pinHash?: string };

/** An adult renews on the child's device with their PIN, also without internet. */
export function RenewScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [target, setTarget] = useState<RenewTarget>();
  const [choice, setChoice] = useState<PassChoice>(() => ({
    length: 'week',
    date: toLocalDate(new Date()),
  }));
  const [pin, setPin] = useState('');
  const [result, setResult] = useState<PinCheck>();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    void loadTarget()
      .then((loaded) => {
        if (loaded) setTarget(loaded);
        else navigate('/', { replace: true });
      })
      .catch(() => navigate('/', { replace: true }));
  }, [navigate]);

  const endsAt = passEnd(choice, MAX_RENEWAL_DAYS);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target?.pinHash || !endsAt) return;
    setChecking(true);
    try {
      const check = await checkGrownUpPin(pin, target.pinHash);
      setPin('');
      setResult(check);
      if (check !== 'right') return;
      await renewOnDevice(target.childId, endsAt);
      void import('../sync/run-sync').then((sync) => sync.runSyncAfterCurrent());
      navigate('/map', { replace: true });
    } finally {
      setChecking(false);
    }
  }

  return (
    <ScreenFrame
      topBar={
        <TopBar
          title={t('renew.title')}
          backLabel={t('nav.back')}
          onBack={() => navigate('/waiting')}
        />
      }
    >
      {target?.pinHash ? (
        <form
          onSubmit={(event) => void submit(event)}
          className="mx-auto flex w-full max-w-md flex-col gap-5"
        >
          <PassLengthPicker
            lengths={['today', 'week', 'date']}
            maxDays={MAX_RENEWAL_DAYS}
            choice={choice}
            onChange={setChoice}
          />
          <label className="flex flex-col gap-2 text-lg">
            {t('renew.pin')}
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={PIN_LENGTH}
              className="min-h-14 rounded-md border border-border px-3 text-2xl"
              value={pin}
              onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
            />
          </label>
          {result === 'wrong' || result === 'wait' ? (
            <p role="alert" className="text-lg text-retry">
              {t(`renew.${result}`)}
            </p>
          ) : null}
          <Button type="submit" size="lg" disabled={checking || !endsAt || pin.length < PIN_LENGTH}>
            {t('renew.submit')}
          </Button>
        </form>
      ) : null}
      {target ? (
        <div className="mx-auto flex w-full max-w-md flex-col gap-3">
          <p className="text-lg">{t(target.pinHash ? 'renew.longer' : 'renew.noPin')}</p>
          <Button
            variant={target.pinHash ? 'secondary' : 'primary'}
            onClick={() => navigate('/parent')}
          >
            {t('renew.useAccount')}
          </Button>
        </div>
      ) : null}
    </ScreenFrame>
  );
}

async function loadTarget(): Promise<RenewTarget | undefined> {
  const childId = await getActiveChildId();
  if (childId === LOCAL_CHILD_ID) return undefined;
  return { childId, pinHash: (await getStoredAccess(childId))?.pinHash };
}
