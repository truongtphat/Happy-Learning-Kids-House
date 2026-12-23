import { Button, Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { ModalDialog } from '../../shared/ui/ModalDialog';
import { NunuPicture } from '../../shared/ui/NunuPicture';

export type LeaveQuestionProps = { onStay: () => void; onLeave: () => void };

/** Asked once on Back, so a stray tap never ends a lesson. */
export function LeaveQuestion({ onStay, onLeave }: LeaveQuestionProps) {
  const { t } = useTranslation();
  return (
    <ModalDialog titleId="leave-title" textId="leave-text" onDismiss={onStay}>
      <NunuPicture pose="stand" label="" className="h-36 w-auto short:h-24" />
      <h2 id="leave-title" className="font-heading text-3xl">
        {t('lesson.leaveTitle')}
      </h2>
      <p id="leave-text">{t('lesson.leaveText')}</p>
      <Button size="lg" icon={<Icon name="play" />} className="w-full" onClick={onStay}>
        {t('lesson.stay')}
      </Button>
      <Button variant="secondary" className="w-full" onClick={onLeave}>
        {t('lesson.leave')}
      </Button>
    </ModalDialog>
  );
}
