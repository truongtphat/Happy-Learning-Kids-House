import { Button, ChoiceTile } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PICTURE_EMOJI, PICTURE_IDS, type PictureId, PIN_LENGTH } from './avatars';

type PicturePinProps = {
  title: string;
  onConfirm: (pictures: PictureId[]) => void;
  errorMessage?: string;
};

export function PicturePin({ title, onConfirm, errorMessage }: PicturePinProps) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<PictureId[]>([]);

  function toggle(picture: PictureId) {
    if (selected.includes(picture)) {
      setSelected(selected.filter((item) => item !== picture));
    } else if (selected.length < PIN_LENGTH) {
      setSelected([...selected, picture]);
    }
  }

  return (
    <section className="flex flex-col gap-6">
      <h2 className="font-heading text-2xl font-semibold md:text-3xl">{title}</h2>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:gap-5">
        {PICTURE_IDS.map((picture) => (
          <ChoiceTile
            fill
            key={picture}
            label={t(`pin.pictures.${picture}`)}
            icon={
              <span className="text-5xl leading-none md:text-7xl">{PICTURE_EMOJI[picture]}</span>
            }
            state={selected.includes(picture) ? 'selected' : 'idle'}
            onSelect={() => toggle(picture)}
          />
        ))}
      </div>
      <p aria-live="polite" className="text-xl">
        {t('pin.selected', { count: selected.length })}
      </p>
      {errorMessage ? (
        <p role="alert" className="text-xl text-retry">
          {errorMessage}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => setSelected([])}>
          {t('pin.reset')}
        </Button>
        <Button disabled={selected.length !== PIN_LENGTH} onClick={() => onConfirm(selected)}>
          {t('pin.confirm')}
        </Button>
      </div>
    </section>
  );
}
