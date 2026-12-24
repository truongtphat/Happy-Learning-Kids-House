import type { ActivityType } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { Dialog } from '../../shared/ui/Dialog';
import { FORMATS_IN_ORDER } from './format-pictures';
import { FormatPicture } from './FormatPicture';

interface FormatPickerProps {
  onPick: (type: ActivityType) => void;
  onClose: () => void;
}

export function FormatPicker({ onPick, onClose }: FormatPickerProps) {
  const { t } = useTranslation();

  return (
    <Dialog title={t('editor.formats.title')} size="wide" onClose={onClose}>
      <ul className="grid gap-3 min-[640px]:grid-cols-2 min-[960px]:grid-cols-3">
        {FORMATS_IN_ORDER.map((type) => (
          <li key={type}>
            <FormatButton type={type} onPick={() => onPick(type)} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end">
        <Button size="compact" variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      </div>
    </Dialog>
  );
}

function FormatButton({ type, onPick }: { type: ActivityType; onPick: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onPick}
      className="flex size-full items-center gap-4 rounded-xl border border-border p-3 text-left hover:bg-surface-muted focus-visible:outline-3 focus-visible:outline-primary"
    >
      <FormatPicture type={type} />
      <span className="min-w-0">
        <span className="block font-bold">{t(`editor.activityTypes.${type}`)}</span>{' '}
        <span className="block text-ink-soft">{t(`editor.formats.about.${type}`)}</span>
      </span>
    </button>
  );
}
