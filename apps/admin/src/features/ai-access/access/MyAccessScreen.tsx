import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../../shared/api/use-loadable';
import { Notice } from '../../../shared/ui/Notice';
import { loadMe } from '../ai-access-api';
import { AccessStateScreen } from './AccessStateScreen';
import { ConnectHelp } from './ConnectHelp';
import { ConnectionList } from './ConnectionList';
import { useAreaNames } from './use-area-names';

export function MyAccessScreen() {
  const { t } = useTranslation();
  const areaNames = useAreaNames();
  const [state] = useLoadable(loadMe);

  if (state.status === 'loading') return <p role="status">{t('nav.loading')}</p>;
  if (state.status === 'failed') return <Notice tone="error">{t(state.errorKey)}</Notice>;
  const me = state.data;
  if (me.accessState && me.accessState !== 'approved') return <AccessStateScreen me={me} />;
  if (me.areas.length === 0) {
    return <Notice tone="warning">{t('aiAccess.connect.noAccess')}</Notice>;
  }

  return (
    <div className="flex flex-col gap-5">
      <p>{t('aiAccess.mayMake', { areas: areaNames(me.areas) })}</p>
      <ConnectHelp />
      <ConnectionList />
    </div>
  );
}
