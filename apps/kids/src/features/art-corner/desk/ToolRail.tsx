import { Button, Icon, type IconProps } from '@dreamylearn/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { MAX_ZOOM } from '../engine/zoom';
import type { CrayonChoice } from './crayon-choice';
import { EraserShape } from './EraserShape';

const ZOOM_STEP = 1.6;

export type ToolRailProps = {
  tools: { canUndo: boolean; canRedo: boolean; zoom: number };
  sizes: readonly number[];
  choice: CrayonChoice;
  onChoose: (change: Partial<CrayonChoice>) => void;
  onUndo: () => void;
  onRedo: () => void;
  onZoom: (factor: number) => void;
  onBack: () => void;
};

export function ToolRail(props: ToolRailProps) {
  const { tools, sizes, choice, onChoose, onUndo, onRedo, onZoom, onBack } = props;
  const { t } = useTranslation();

  return (
    <div className="grid content-center gap-2 overflow-y-auto wide:grid-cols-[repeat(2,64px)] flat:grid-cols-[repeat(3,56px)] flat:gap-1.5 upright:grid-cols-6 upright:gap-1">
      <Button
        variant="secondary"
        icon={<Icon name="back" />}
        aria-label={t('nav.back')}
        onClick={onBack}
        className="px-0 wide:col-span-2"
      >
        <span className="hidden wide:inline">{t('nav.back')}</span>
      </Button>
      <IconTool icon="undo" label={t('draw.undo')} disabled={!tools.canUndo} onPress={onUndo} />
      <IconTool icon="redo" label={t('draw.redo')} disabled={!tools.canRedo} onPress={onRedo} />
      <IconTool
        icon="zoomOut"
        label={t('draw.zoomOut')}
        disabled={tools.zoom <= 1}
        onPress={() => onZoom(1 / ZOOM_STEP)}
      />
      <IconTool
        icon="zoomIn"
        label={t('draw.zoomIn')}
        disabled={tools.zoom >= MAX_ZOOM}
        onPress={() => onZoom(ZOOM_STEP)}
      />
      <Tool
        label={t('draw.eraser')}
        pressed={choice.erasing}
        onPress={() => onChoose({ erasing: !choice.erasing })}
      >
        <EraserShape />
      </Tool>
      <div
        role="group"
        aria-label={t('draw.sizes')}
        className="contents upright:col-span-full upright:flex upright:gap-1"
      >
        {sizes.map((size, index) => (
          <Tool
            key={size}
            label={t('draw.size', { number: index + 1 })}
            pressed={choice.size === index}
            onPress={() => onChoose({ size: index })}
          >
            <SizeDot size={size} largest={sizes.at(-1)!} choice={choice} />
          </Tool>
        ))}
      </div>
    </div>
  );
}

type ToolProps = {
  label: string;
  disabled?: boolean;
  pressed?: boolean;
  onPress: () => void;
  children: ReactNode;
};

function Tool({ label, disabled, pressed, onPress, children }: ToolProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onPress}
      className="grid h-14 w-full place-items-center rounded-[18px] border-3 border-transparent bg-card focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-primary disabled:opacity-40 aria-pressed:border-primary aria-pressed:bg-primary-soft wide:h-15"
    >
      {children}
    </button>
  );
}

type IconToolProps = Omit<ToolProps, 'children' | 'pressed'> & { icon: IconProps['name'] };

function IconTool({ icon, ...tool }: IconToolProps) {
  return (
    <Tool {...tool}>
      <Icon name={icon} />
    </Tool>
  );
}

type SizeDotProps = { size: number; largest: number; choice: CrayonChoice };

/** Not to scale: the thinnest must be seen, and the thickest must not touch its frame. */
function SizeDot({ size, largest, choice }: SizeDotProps) {
  const share = size / largest;
  const width = Math.round(8 + 34 * Math.sqrt(share) * (share > 0.3 ? 1 : 0.75));
  return (
    <span
      aria-hidden="true"
      className="block rounded-full bg-ink-soft ring-1 ring-ink/15"
      style={{ width, height: width, ...(choice.erasing ? {} : { background: choice.color }) }}
    />
  );
}
