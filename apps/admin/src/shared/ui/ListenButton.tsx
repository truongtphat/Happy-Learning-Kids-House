import { Button, Icon } from '@dreamylearn/ui';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export type SoundSource = { url: string; release?: () => void };

type ListenButtonProps = {
  /** What is played, for the accessible name. */
  name: string;
  /** Called on every tap, so a sound is only loaded when somebody wants to hear it. */
  openSource: () => Promise<SoundSource | undefined>;
};

export function ListenButton({ name, openSource }: ListenButtonProps) {
  const { t } = useTranslation();
  const stopRef = useRef<() => void>(undefined);
  const mountedRef = useRef(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopRef.current?.();
    };
  }, []);

  async function play() {
    stopRef.current?.();
    setFailed(false);
    const source = await openSource();
    if (!mountedRef.current) return source?.release?.();
    if (!source) return setFailed(true);

    stopRef.current?.();
    const audio = new Audio(source.url);
    const stop = () => {
      audio.pause();
      source.release?.();
      stopRef.current = undefined;
    };
    stopRef.current = stop;
    audio.onended = stop;
    try {
      await audio.play();
    } catch {
      // A second tap also interrupts play(); only the sound still in use has really failed.
      if (stopRef.current === stop) {
        stop();
        setFailed(true);
      }
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        size="compact"
        variant="secondary"
        icon={<Icon name="sound" size={20} />}
        aria-label={`${t('common.listen')}: ${name}`}
        onClick={() => void play()}
      >
        {t('common.listen')}
      </Button>
      {failed ? <span role="alert">{t('errors.generic')}</span> : null}
    </span>
  );
}
