import original from '@dreamylearn/content/art-corner.json';
import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { Notice } from '../../shared/ui/Notice';
import type { CrayonKit } from './art-corner-api';
import { CrayonBoxes } from './CrayonBoxes';
import { CrayonSizes } from './CrayonSizes';
import { kitProblem } from './kit-draft';

const ORIGINAL_KIT: CrayonKit = {
  boxes: original.boxes.map((box) => ({ ...box, shown: true })),
  sizes: original.sizes,
};

type CrayonsProps = {
  kit: CrayonKit;
  hasChanges: boolean;
  busy: boolean;
  onChange: (kit: CrayonKit) => void;
  onSave: () => void;
};

/** Unlike pictures, the crayons are saved together. */
export function Crayons({ kit, hasChanges, busy, onChange, onSave }: CrayonsProps) {
  const { t } = useTranslation();
  const [resetting, setResetting] = useState(false);
  const problem = kitProblem(kit);

  return (
    <div className="flex flex-col gap-5">
      <CrayonBoxes kit={kit} onChange={onChange} />
      <CrayonSizes kit={kit} onChange={onChange} />
      {problem ? <Notice tone="warning">{t(problem)}</Notice> : null}
      <div className="flex flex-wrap gap-3">
        <Button
          size="compact"
          disabled={busy || !hasChanges || problem !== undefined}
          onClick={onSave}
        >
          {t(busy ? 'artCorner.saving' : 'artCorner.saveCrayons')}
        </Button>
        <Button size="compact" variant="ghost" onClick={() => setResetting(true)}>
          {t('artCorner.original.button')}
        </Button>
      </div>
      {resetting ? (
        <ConfirmDialog
          title={t('artCorner.original.button')}
          confirmLabel={t('common.continue')}
          onConfirm={() => {
            onChange(ORIGINAL_KIT);
            setResetting(false);
          }}
          onCancel={() => setResetting(false)}
        >
          <p>{t('artCorner.original.question')}</p>
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
