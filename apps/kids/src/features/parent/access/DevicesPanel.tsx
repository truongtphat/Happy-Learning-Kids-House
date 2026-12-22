import { Button } from '@dreamylearn/ui';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { createLinkCode, disconnectDevice, type LinkedDevice, listDevices } from './access-api';
import { QrCode } from './QrCode';

export function DevicesPanel({ childId }: { childId: string }) {
  const { t, i18n } = useTranslation();
  const [devices, setDevices] = useState<LinkedDevice[]>([]);
  const [code, setCode] = useState<string>();
  const [errorKey, setErrorKey] = useState<string>();

  const reload = useCallback(async () => {
    const result = await listDevices(childId);
    if (result.ok) setDevices(result.data);
    setErrorKey(result.ok ? undefined : result.errorKey);
  }, [childId]);

  useEffect(() => {
    let mounted = true;
    void listDevices(childId).then((result) => {
      if (mounted && result.ok) setDevices(result.data);
    });
    return () => {
      mounted = false;
    };
  }, [childId]);

  async function showCode() {
    const result = await createLinkCode(childId);
    if (result.ok) setCode(result.data.code);
    setErrorKey(result.ok ? undefined : result.errorKey);
  }

  async function disconnect(deviceId: string) {
    const result = await disconnectDevice(childId, deviceId);
    if (result.ok) await reload();
    else setErrorKey(result.errorKey);
  }

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(value));

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-surface-muted p-4">
      {code ? (
        <div className="flex flex-col items-center gap-3 text-center">
          <p>{t('devices.scan')}</p>
          <QrCode text={`${window.location.origin}/open#${code}`} label={t('devices.qrLabel')} />
          <p>{t('devices.orType', { address: `${window.location.host}/open` })}</p>
          <p className="font-heading text-3xl tracking-widest">
            {`${code.slice(0, 4)}-${code.slice(4)}`}
          </p>
          <p className="text-ink-soft">{t('devices.expires')}</p>
        </div>
      ) : (
        <Button size="sm" variant="secondary" onClick={() => void showCode()}>
          {t('devices.add')}
        </Button>
      )}
      {errorKey ? (
        <p role="alert" className="text-retry">
          {t(errorKey)}
        </p>
      ) : null}
      {code ? (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => void reload().then(() => setCode(undefined))}
        >
          {t('devices.done')}
        </Button>
      ) : null}
      {devices.length > 0 ? (
        <ul className="flex flex-col gap-3" aria-label={t('devices.list')}>
          {devices.map((device) => (
            <li key={device.id} className="flex flex-wrap items-center justify-between gap-3">
              <span>
                {t(`devices.kinds.${device.deviceKind}`)}
                <span className="block text-ink-soft">
                  {t('devices.lastSeen', { date: formatDate(device.lastSeenAt) })}
                </span>
              </span>
              <Button size="sm" variant="ghost" onClick={() => void disconnect(device.id)}>
                {t('devices.disconnect')}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-ink-soft">{t('devices.disconnectNote')}</p>
    </section>
  );
}
