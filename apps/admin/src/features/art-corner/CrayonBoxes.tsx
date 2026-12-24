import { useLanguage } from '@dreamylearn/language/i18n';
import { Button, ToolIcon } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { IconButton } from '../../shared/ui/IconButton';
import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { Panel } from '../../shared/ui/Panel';
import type { CrayonBox, CrayonKit } from './art-corner-api';
import {
  addBox,
  addColor,
  canAddBox,
  canAddColor,
  canRemoveColor,
  changeBox,
  isLastShownBox,
  readColor,
  removeBox,
  replaceAt,
} from './kit-draft';
import { NameFields } from './NameFields';

type CrayonBoxesProps = { kit: CrayonKit; onChange: (kit: CrayonKit) => void };

export function CrayonBoxes({ kit, onChange }: CrayonBoxesProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [removing, setRemoving] = useState<CrayonBox>();

  return (
    <Panel title={t('artCorner.boxes.title')}>
      <ul className="flex flex-col gap-5">
        {kit.boxes.map((box, index) => (
          <li
            key={box.id}
            aria-label={box.name[language] || t('artCorner.boxes.box', { number: index + 1 })}
            className="flex flex-col gap-3 border-b border-border pb-5"
          >
            <BoxFields
              box={box}
              isLastShown={isLastShownBox(kit, box)}
              onChange={(change) => onChange(changeBox(kit, box.id, change))}
              onRemove={() => setRemoving(box)}
            />
          </li>
        ))}
      </ul>
      {canAddBox(kit) ? (
        <Button
          size="compact"
          variant="secondary"
          className="mt-5"
          icon={<ToolIcon name="plus" size={20} />}
          onClick={() => onChange(addBox(kit, crypto.randomUUID()))}
        >
          {t('artCorner.boxes.add')}
        </Button>
      ) : null}
      {removing ? (
        <ConfirmDialog
          title={t('artCorner.removeQuestion')}
          confirmLabel={t('artCorner.remove')}
          onConfirm={() => {
            onChange(removeBox(kit, removing.id));
            setRemoving(undefined);
          }}
          onCancel={() => setRemoving(undefined)}
        >
          <p>{t('artCorner.boxes.drawingsStay')}</p>
        </ConfirmDialog>
      ) : null}
    </Panel>
  );
}

type BoxFieldsProps = {
  box: CrayonBox;
  isLastShown: boolean;
  onChange: (change: Partial<CrayonBox>) => void;
  onRemove: () => void;
};

function BoxFields({ box, isLastShown, onChange, onRemove }: BoxFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <NameFields name={box.name} onChange={(name) => onChange({ name })} />
      </div>
      <ol className="flex flex-wrap gap-3">
        {box.colors.map((color, index) => (
          <li key={index}>
            <ColorField
              color={color}
              number={index + 1}
              onChange={(next) => onChange({ colors: replaceAt(box.colors, index, next) })}
              onRemove={
                canRemoveColor(box)
                  ? () => onChange({ colors: box.colors.filter((_, other) => other !== index) })
                  : undefined
              }
            />
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto font-bold">{t(box.shown ? 'artCorner.shown' : 'artCorner.hidden')}</p>
        {canAddColor(box) ? (
          <Button
            size="compact"
            variant="secondary"
            onClick={() => onChange({ colors: addColor(box) })}
          >
            {t('artCorner.boxes.addColor')}
          </Button>
        ) : null}
        <Button
          size="compact"
          variant="ghost"
          disabled={isLastShown}
          onClick={() => onChange({ shown: !box.shown })}
        >
          {t(box.shown ? 'artCorner.hide' : 'artCorner.show')}
        </Button>
        <Button size="compact" variant="ghost" disabled={isLastShown} onClick={onRemove}>
          {t('artCorner.remove')}
        </Button>
      </div>
      {isLastShown ? <p className="text-ink-soft">{t('artCorner.errors.noVisibleBox')}</p> : null}
    </>
  );
}

type ColorFieldProps = {
  color: string;
  number: number;
  onChange: (color: string) => void;
  onRemove?: () => void;
};

function ColorField({ color, number, onChange, onRemove }: ColorFieldProps) {
  const { t } = useTranslation();
  // While it is typed, a code may be incomplete.
  const [typed, setTyped] = useState<string>();

  return (
    <div className="flex items-center gap-1 rounded-xl border border-border p-1">
      <input
        type="color"
        aria-label={t('artCorner.boxes.color', { number })}
        className="size-11 cursor-pointer rounded-lg bg-card"
        value={color}
        onChange={(event) => onChange(event.target.value)}
      />
      <input
        aria-label={t('artCorner.boxes.code', { number })}
        className={`${INPUT_CLASSES} max-w-28`}
        value={typed ?? color}
        maxLength={7}
        spellCheck={false}
        onChange={(event) => {
          setTyped(event.target.value);
          const next = readColor(event.target.value);
          if (next) onChange(next);
        }}
        onBlur={() => setTyped(undefined)}
      />
      {onRemove ? (
        <IconButton
          label={t('artCorner.boxes.removeColor', { number })}
          icon={<ToolIcon name="close" size={20} />}
          onClick={onRemove}
        />
      ) : null}
    </div>
  );
}
