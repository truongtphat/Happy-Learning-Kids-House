import { Button, Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { UpdateButton, useOnline } from '../../shared/app-update';
import { QuietScreen } from '../../shared/ui/QuietScreen';

/** The lesson has a question format this app does not know; all other lessons can be played. */
export function NewerAppNeeded({ onBackToMap }: { onBackToMap: () => void }) {
  const { t } = useTranslation();
  const isOnline = useOnline();
  return (
    <QuietScreen pose="think" nunuLabel={t('lesson.nunuLabel')} title={t('lesson.newerAppNeeded')}>
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          size="lg"
          variant={isOnline ? 'secondary' : 'primary'}
          icon={<Icon name="map" />}
          onClick={onBackToMap}
        >
          {t('common.backToMap')}
        </Button>
        {isOnline ? <UpdateButton /> : null}
      </div>
    </QuietScreen>
  );
}
