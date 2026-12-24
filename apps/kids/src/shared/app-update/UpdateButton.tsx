import { Button, Icon } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { startNewestApp } from './start-newest-app';

export function UpdateButton() {
  const { t } = useTranslation();
  const [isStarting, setIsStarting] = useState(false);

  return (
    <Button
      size="lg"
      icon={<Icon name="again" />}
      disabled={isStarting}
      onClick={() => {
        setIsStarting(true);
        void startNewestApp();
      }}
    >
      {t('common.update')}
    </Button>
  );
}
