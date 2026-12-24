import { Button } from '@dreamylearn/ui';
import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { LINE_LIMITS } from './clean-lines';
import { toLines } from './line-picture';

export type Scan = {
  id: number;
  name: string;
  picture: ImageData;
  limit: number;
  errorKey?: string;
};

type ScanCardProps = {
  scan: Scan;
  busy: boolean;
  onLimit: (limit: number) => void;
  onRemove: () => void;
};

/** What the scan becomes, before it is added. */
export function ScanCard({ scan, busy, onLimit, onRemove }: ScanCardProps) {
  const { t } = useTranslation();
  const { name, picture, limit, errorKey } = scan;
  const sliderId = useId();
  const before = useRef<HTMLCanvasElement>(null);
  const after = useRef<HTMLCanvasElement>(null);

  useEffect(() => before.current?.getContext('2d')?.putImageData(picture, 0, 0), [picture]);
  useEffect(
    () => after.current?.getContext('2d')?.putImageData(toLines(picture, limit), 0, 0),
    [picture, limit],
  );

  return (
    <li aria-label={name} className="flex flex-wrap items-center gap-4 border-t border-border pt-4">
      {(
        [
          ['before', before],
          ['after', after],
        ] as const
      ).map(([key, canvas]) => (
        <figure key={key} className="flex flex-col gap-1 text-center">
          <canvas
            ref={canvas}
            width={picture.width}
            height={picture.height}
            className="size-40 rounded-xl border border-border bg-card"
          />
          <figcaption>{t(`artCorner.add.${key}`)}</figcaption>
        </figure>
      ))}
      <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2">
        <p className="font-bold break-words">{name}</p>
        <label htmlFor={sliderId}>{t('artCorner.add.strength')}</label>
        <input
          id={sliderId}
          type="range"
          className="h-11 w-full accent-primary"
          min={LINE_LIMITS.min}
          max={LINE_LIMITS.max}
          value={limit}
          disabled={busy}
          onChange={(event) => onLimit(Number(event.target.value))}
        />
        {errorKey ? <p role="alert">{t(errorKey)}</p> : null}
        <Button
          size="compact"
          variant="ghost"
          className="self-start"
          disabled={busy}
          onClick={onRemove}
        >
          {t('artCorner.remove')}
        </Button>
      </div>
    </li>
  );
}
