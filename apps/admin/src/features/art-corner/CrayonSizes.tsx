import { THICKEST_CRAYON, THINNEST_CRAYON } from '@dreamylearn/lesson-schema';
import { Button, ToolIcon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { IconButton } from '../../shared/ui/IconButton';
import { Panel } from '../../shared/ui/Panel';
import type { CrayonKit } from './art-corner-api';
import { addSize, canAddSize, canRemoveSize, changeSize } from './kit-draft';

type CrayonSizesProps = { kit: CrayonKit; onChange: (kit: CrayonKit) => void };

export function CrayonSizes({ kit, onChange }: CrayonSizesProps) {
  const { t } = useTranslation();
  const { sizes } = kit;
  const setSizes = (next: number[]) => onChange({ ...kit, sizes: next });

  return (
    <Panel title={t('artCorner.sizes.title')}>
      <ol className="flex flex-col gap-3">
        {sizes.map((size, index) => {
          const number = index + 1;
          return (
            <li key={index} className="flex flex-wrap items-center gap-3">
              <SampleLine size={size} />
              <input
                type="range"
                aria-label={t('artCorner.sizes.size', { number })}
                className="h-11 min-w-40 flex-1 accent-primary"
                min={THINNEST_CRAYON}
                max={THICKEST_CRAYON}
                value={size}
                onChange={(event) => setSizes(changeSize(sizes, index, Number(event.target.value)))}
              />
              {canRemoveSize(kit) ? (
                <IconButton
                  label={t('artCorner.sizes.remove', { number })}
                  icon={<ToolIcon name="close" size={20} />}
                  onClick={() => setSizes(sizes.filter((_, other) => other !== index))}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
      {canAddSize(kit) ? (
        <Button
          size="compact"
          variant="secondary"
          className="mt-4"
          icon={<ToolIcon name="plus" size={20} />}
          onClick={() => setSizes(addSize(sizes))}
        >
          {t('artCorner.sizes.add')}
        </Button>
      ) : null}
    </Panel>
  );
}

function SampleLine({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 700 280" aria-hidden="true" className="h-20 w-50 rounded-xl bg-surface-muted">
      <path
        d="M110 165 Q350 75 590 140"
        fill="none"
        strokeWidth={size}
        strokeLinecap="round"
        className="stroke-primary"
      />
    </svg>
  );
}
