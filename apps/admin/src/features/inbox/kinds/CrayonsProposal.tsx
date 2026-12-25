import { useTranslation } from 'react-i18next';

import { Panel } from '../../../shared/ui/Panel';
import type { CrayonKit } from '../../art-corner/art-corner-api';
import type { Proposal } from '../inbox-api';
import { BothNames } from './BothNames';

/** All boxes and sizes: accepting replaces the ones there are. */
export function CrayonsProposal({ proposal }: { proposal: Proposal }) {
  const { t } = useTranslation();
  const { boxes, sizes } = proposal.content as unknown as CrayonKit;
  return (
    <>
      {boxes.map((box) => (
        <Panel key={box.id}>
          <BothNames name={box.name} />
          <p className="text-ink-soft">{t(box.shown ? 'artCorner.shown' : 'artCorner.hidden')}</p>
          <ul className="mt-3 flex flex-wrap gap-3">
            {box.colors.map((color) => (
              <li key={color} className="flex flex-col items-center gap-1">
                <span
                  aria-hidden="true"
                  className="size-14 rounded-full border border-border"
                  style={{ backgroundColor: color }}
                />
                {color}
              </li>
            ))}
          </ul>
        </Panel>
      ))}
      <Panel title={t('inbox.sizes')}>
        <ul className="flex flex-wrap items-end gap-6">
          {sizes.map((size) => (
            <li key={size} className="flex flex-col items-center gap-1">
              <span
                aria-hidden="true"
                className="rounded-full bg-ink"
                style={{ width: size, height: size }}
              />
              {size}
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
