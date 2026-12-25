import { Button, Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { QuietDialog } from '../../shared/ui/QuietDialog';
import type { SessionEnd } from './use-session-end';

const NEXT_SCREEN: Record<SessionEnd, string> = { timeUp: '/time-up', closed: '/waiting' };

export function SessionEndCard({ end }: { end: SessionEnd }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <QuietDialog
      pose="sleep"
      nunuLabel={t('timeUp.nunuLabel')}
      title={t('draw.timeUp')}
      titleId="session-end-title"
    >
      <Button
        size="lg"
        icon={<Icon name="check" />}
        autoFocus
        onClick={() => navigate(NEXT_SCREEN[end], { replace: true })}
      >
        {t('draw.timeUpButton')}
      </Button>
    </QuietDialog>
  );
}
