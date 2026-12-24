import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { Button, Icon } from '@dreamylearn/ui';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Drawing } from './drawings/drawing-types';
import { SheetButton, SheetGrid } from './Sheet';

type MyDrawingsProps = {
  /** Newest first. */
  drawings: readonly Drawing[];
  onOpen: (id: string) => void;
  onThrowAway: (id: string) => void;
};

export function MyDrawings({ drawings, onOpen, onThrowAway }: MyDrawingsProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [askedId, setAskedId] = useState<string>();
  const [keptId, setKeptId] = useState<string>();

  if (drawings.length === 0) return <p className="text-xl text-ink-soft">{t('draw.mineEmpty')}</p>;

  return (
    <SheetGrid>
      {drawings.map(({ id, name: given, thumbnail }) => {
        const name = given ? localize(given, language) : t('draw.blank');
        return (
          <li key={id} className="relative">
            <SheetButton name={name} note={t('draw.continue')} onPress={() => onOpen(id)}>
              <Thumbnail image={thumbnail} />
            </SheetButton>
            {askedId === id ? (
              <div
                role="group"
                aria-label={name}
                className="absolute inset-x-0 top-0 grid min-h-full content-center gap-2 rounded-lg bg-card p-3 text-center shadow-soft"
              >
                <p className="font-heading text-xl font-semibold leading-tight">
                  {t('draw.throwAwayAsk')}
                </p>
                <Button
                  autoFocus
                  className="px-2"
                  onClick={() => {
                    setAskedId(undefined);
                    setKeptId(id);
                  }}
                >
                  {t('draw.keep')}
                </Button>
                <Button variant="secondary" className="px-2" onClick={() => onThrowAway(id)}>
                  {t('draw.throwAway')}
                </Button>
              </div>
            ) : (
              <button
                type="button"
                aria-label={`${t('draw.throwAway')}: ${name}`}
                autoFocus={keptId === id}
                onClick={() => setAskedId(id)}
                className="absolute right-2 top-2 grid size-14 place-items-center rounded-full border-2 border-border bg-card focus-visible:outline-3 focus-visible:outline-primary"
              >
                <Icon name="bin" />
              </button>
            )}
          </li>
        );
      })}
    </SheetGrid>
  );
}

function Thumbnail({ image }: { image: Blob }) {
  const picture = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const address = URL.createObjectURL(image);
    if (picture.current) picture.current.src = address;
    return () => URL.revokeObjectURL(address);
  }, [image]);
  return <img ref={picture} alt="" className="size-full" />;
}
