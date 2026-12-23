import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { ModalDialog } from '../../../shared/ui/ModalDialog';

type UnsavedQuestionProps = { onStay: () => void; onLeave: () => void };

export function UnsavedQuestion({ onStay, onLeave }: UnsavedQuestionProps) {
  const { t } = useTranslation();
  return (
    <ModalDialog titleId="unsaved-title" onDismiss={onStay}>
      <h2 id="unsaved-title" className="font-heading text-2xl font-semibold">
        {t('paths.leaveQuestion')}
      </h2>
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="sm" onClick={onStay}>
          {t('children.cancel')}
        </Button>
        <Button size="sm" variant="secondary" onClick={onLeave}>
          {t('paths.leave')}
        </Button>
      </div>
    </ModalDialog>
  );
}
