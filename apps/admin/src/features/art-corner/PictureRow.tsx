import { useLanguage } from '@dreamylearn/language/i18n';
import { COLORING_THEMES } from '@dreamylearn/lesson-schema';
import { Button, ToolIcon } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { IconButton } from '../../shared/ui/IconButton';
import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { MediaPicture } from '../media/MediaPicture';
import type { ArtName, ColoringPicture, PictureChange } from './art-corner-api';
import { NameFields } from './NameFields';

type PictureRowProps = {
  picture: ColoringPicture;
  busy: boolean;
  isFirst: boolean;
  isLast: boolean;
  onChange: (change: PictureChange) => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
  /** Left out when no kids app is set up to show it. */
  onTry?: () => void;
};

const isSameName = (one: ArtName, other: ArtName) => one.en === other.en && one.vi === other.vi;

/** Every change is saved by itself: names when the field is left. */
export function PictureRow(props: PictureRowProps) {
  const { picture, busy, isFirst, isLast, onChange, onMove, onRemove, onTry } = props;
  const { t } = useTranslation();
  const language = useLanguage();
  const [name, setName] = useState(picture.name);
  const label = name[language] || name.en || name.vi || t('artCorner.pictures.noName');

  function saveName() {
    if (!isSameName(name, picture.name)) onChange({ name });
  }

  return (
    <li
      aria-label={label}
      className="flex flex-wrap gap-4 rounded-[var(--radius-card)] border border-border bg-card p-4"
    >
      <MediaPicture
        mediaId={picture.mediaId}
        name={label}
        className="size-32 rounded-xl border border-border bg-card"
      />
      <div className="flex min-w-0 flex-1 basis-72 flex-col gap-3">
        <div className="flex flex-wrap gap-3">
          <NameAndTheme
            name={name}
            theme={picture.theme}
            onName={setName}
            onLeave={saveName}
            onTheme={(theme) => onChange({ theme })}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-auto font-bold">
            {t(picture.shown ? 'artCorner.shown' : 'artCorner.hidden')}
          </p>
          <IconButton
            label={t('artCorner.pictures.up', { name: label })}
            icon={<ToolIcon name="up" />}
            disabled={busy || isFirst}
            onClick={() => onMove(-1)}
          />
          <IconButton
            label={t('artCorner.pictures.down', { name: label })}
            icon={<ToolIcon name="down" />}
            disabled={busy || isLast}
            onClick={() => onMove(1)}
          />
          {onTry ? (
            <Button size="compact" variant="ghost" onClick={onTry}>
              {t('artCorner.try')}
            </Button>
          ) : null}
          <Button
            size="compact"
            variant="secondary"
            disabled={busy}
            onClick={() => onChange({ shown: !picture.shown })}
          >
            {t(picture.shown ? 'artCorner.hide' : 'artCorner.show')}
          </Button>
          <Button size="compact" variant="ghost" disabled={busy} onClick={onRemove}>
            {t('artCorner.remove')}
          </Button>
        </div>
      </div>
    </li>
  );
}

type NameAndThemeProps = {
  name: ArtName;
  theme: string;
  onName: (name: ArtName) => void;
  onLeave: () => void;
  onTheme: (theme: string) => void;
};

function NameAndTheme({ name, theme, onName, onLeave, onTheme }: NameAndThemeProps) {
  const { t } = useTranslation();
  return (
    <>
      <NameFields name={name} onChange={onName} onLeave={onLeave} />
      <label className="flex flex-col gap-1">
        {t('artCorner.theme')}
        <select
          className={INPUT_CLASSES}
          value={theme}
          onChange={(event) => onTheme(event.target.value)}
        >
          {COLORING_THEMES.map((each) => (
            <option key={each} value={each}>
              {t(`artCorner.themes.${each}`)}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
