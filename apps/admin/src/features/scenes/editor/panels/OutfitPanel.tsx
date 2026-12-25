import { BACKPACK_COLORS, HEAD_ITEMS, type Outfit, SCARF_COLORS } from '@dreamylearn/lesson-schema';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';
import { Panel } from '../../../../shared/ui/Panel';
import type { ChangeScene } from '../canvas/FriendHandle';
import { setOutfit } from '../logic/scene-ops';

/** Close to what the kids app draws; the scene beside it shows the real color. */
const SWATCHES: Record<Outfit['scarf'] | Outfit['backpack'], string> = {
  mustard: '#dfae4a',
  coral: '#d98573',
  teal: '#5f9a96',
  lilac: '#a98bc0',
  cream: '#e9dfc8',
  blue: '#6d94ab',
  green: '#7d9f6e',
  rose: '#c98585',
  plum: '#8b769f',
  sand: '#c9a874',
};

type OutfitPanelProps = { outfit: Outfit; change: ChangeScene };

export function OutfitPanel({ outfit, change }: OutfitPanelProps) {
  const { t } = useTranslation();
  return (
    <Panel title={t('scenes.outfit.title')} className="flex flex-col gap-3">
      <select
        aria-label={t('scenes.outfit.title')}
        className={INPUT_CLASSES}
        value={outfit.head}
        onChange={(event) =>
          change((scene) => setOutfit(scene, { head: event.target.value as Outfit['head'] }))
        }
      >
        {HEAD_ITEMS.map((item) => (
          <option key={item} value={item}>
            {t(`scenes.head.${item}`)}
          </option>
        ))}
      </select>
      <Colors
        label={t('scenes.outfit.scarf')}
        colors={SCARF_COLORS}
        value={outfit.scarf}
        onChange={(scarf) => change((scene) => setOutfit(scene, { scarf }))}
      />
      <Colors
        label={t('scenes.outfit.backpack')}
        colors={BACKPACK_COLORS}
        value={outfit.backpack}
        onChange={(backpack) => change((scene) => setOutfit(scene, { backpack }))}
      />
    </Panel>
  );
}

type ColorsProps<T extends keyof typeof SWATCHES> = {
  label: string;
  colors: readonly T[];
  value: T;
  onChange: (color: T) => void;
};

function Colors<T extends keyof typeof SWATCHES>({
  label,
  colors,
  value,
  onChange,
}: ColorsProps<T>) {
  const { t } = useTranslation();
  const name = useId();
  const colorName = (color: string) => t(`scenes.colors.${color}`);
  return (
    <fieldset>
      <legend>
        {label}: {colorName(value)}
      </legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {colors.map((color) => (
          <label
            key={color}
            title={colorName(color)}
            className="grid size-11 cursor-pointer place-items-center rounded-full border border-ink-soft has-checked:outline-3 has-checked:outline-offset-2 has-checked:outline-primary has-focus-visible:border-3 has-focus-visible:border-ink"
            style={{ backgroundColor: SWATCHES[color] }}
          >
            <input
              type="radio"
              name={name}
              aria-label={colorName(color)}
              className="sr-only"
              checked={color === value}
              onChange={() => onChange(color)}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
