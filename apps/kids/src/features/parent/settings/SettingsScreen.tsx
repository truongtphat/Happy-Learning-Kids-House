import { LANGUAGES, toLanguage } from '@dreamylearn/language';
import { changeLanguage } from '@dreamylearn/language/i18n';
import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ADULT_INPUT } from '../../../shared/ui/adult-input';
import { DrawingsWarning } from '../../../shared/ui/DrawingsWarning';
import { clearAccountLocalData } from '../../progress/clear-account-data';
import { countDrawings } from '../../progress/count-drawings';
import { getTimeLimitMinutes, TIME_LIMIT_OPTIONS } from '../../time-limit';
import { type ChildProfile, saveTimeLimit } from '../children-api';
import { PrivacyLink } from '../PrivacyLink';
import { logout } from '../session';
import { Field } from '../shared/Field';
import { Panel } from '../shared/Panel';
import { PanelColumns } from '../shared/PanelColumns';
import { deleteAccount, exportAccount } from './account-api';
import { downloadJson } from './download-json';
import { GrownUpPinSection } from './GrownUpPinSection';

type SettingsScreenProps = { child?: ChildProfile; onAccountDeleted: () => void };

type ExportStatus = 'idle' | 'done' | 'error';

type DeleteStatus = 'idle' | 'wrongPassword' | 'error';

const countAllDrawings = () => countDrawings({});

export function SettingsScreen({ child, onAccountDeleted }: SettingsScreenProps) {
  const { t, i18n } = useTranslation();
  const [savedForChildId, setSavedForChildId] = useState<string>();
  const [savingTimeLimit, setSavingTimeLimit] = useState(false);
  const [timeLimitErrorKey, setTimeLimitErrorKey] = useState<string>();
  const [exportStatus, setExportStatus] = useState<ExportStatus>('idle');
  const [exporting, setExporting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteStatus, setDeleteStatus] = useState<DeleteStatus>('idle');

  async function runExport() {
    setExporting(true);
    const reply = await exportAccount();
    setExporting(false);
    if (!reply.ok) {
      setExportStatus('error');
      return;
    }
    downloadJson('dreamylearn-export.json', reply.data);
    setExportStatus('done');
  }

  async function chooseTimeLimit(value: string) {
    if (!child) return;
    setSavingTimeLimit(true);
    const reply = await saveTimeLimit(child.id, Number(value));
    setSavingTimeLimit(false);
    setTimeLimitErrorKey(reply.ok ? undefined : reply.errorKey);
    setSavedForChildId(reply.ok ? child.id : undefined);
  }

  async function confirmDelete() {
    setDeleting(true);
    const reply = await deleteAccount(password);
    setPassword('');
    setDeleting(false);
    if (!reply.ok) {
      setDeleteStatus(reply.status === 401 ? 'wrongPassword' : 'error');
      return;
    }
    try {
      await clearAccountLocalData();
    } catch {
      // The account is already gone on the server; a local storage error must not block sign-out.
    }
    void logout();
    onAccountDeleted();
  }

  function cancelDelete() {
    setConfirmingDelete(false);
    setPassword('');
    setDeleteStatus('idle');
  }

  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-heading text-2xl font-semibold md:text-3xl">{t('settings.title')}</h2>
      <PanelColumns
        left={
          <>
            <Panel title={t('settings.language')} titleId="settings-language">
              <select
                aria-labelledby="settings-language"
                className={ADULT_INPUT}
                value={i18n.language}
                onChange={(event) => void changeLanguage(toLanguage(event.target.value))}
              >
                {LANGUAGES.map((language) => (
                  <option key={language} value={language}>
                    {t(`children.languageNames.${language}`)}
                  </option>
                ))}
              </select>
            </Panel>

            {child ? (
              <Panel title={t('settings.timeLimit')} titleId="settings-time-limit">
                <p className="text-ink-soft">{t('settings.timeLimitHelp')}</p>
                <select
                  aria-labelledby="settings-time-limit"
                  className={ADULT_INPUT}
                  value={getTimeLimitMinutes(child.id)}
                  disabled={savingTimeLimit}
                  onChange={(event) => void chooseTimeLimit(event.target.value)}
                >
                  {TIME_LIMIT_OPTIONS.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes === 0
                        ? t('settings.timeLimitOff')
                        : t('settings.timeLimitMinutes', { count: minutes })}
                    </option>
                  ))}
                </select>
                {child && savedForChildId === child.id ? (
                  <p role="status">{t('settings.saved')}</p>
                ) : null}
                {timeLimitErrorKey ? (
                  <p role="alert" className="text-retry">
                    {t(timeLimitErrorKey)}
                  </p>
                ) : null}
              </Panel>
            ) : null}
          </>
        }
        right={
          <>
            <GrownUpPinSection />

            <Panel title={t('settings.dataTitle')}>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void runExport()}
                disabled={exporting}
              >
                {t('settings.export')}
              </Button>
              {exportStatus === 'done' ? <p role="status">{t('settings.exportDone')}</p> : null}
              {exportStatus === 'error' ? (
                <p role="alert" className="text-retry">
                  {t('settings.exportError')}
                </p>
              ) : null}
            </Panel>

            <Panel title={t('settings.deleteTitle')}>
              {confirmingDelete ? (
                <div className="flex flex-col gap-4">
                  <p>{t('settings.deleteWarning')}</p>
                  <DrawingsWarning count={countAllDrawings} />
                  <Field label={t('settings.deletePassword')}>
                    <input
                      type="password"
                      autoComplete="current-password"
                      className={ADULT_INPUT}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                  </Field>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      size="sm"
                      onClick={() => void confirmDelete()}
                      disabled={password === '' || deleting}
                    >
                      {t('settings.deleteConfirm')}
                    </Button>
                    <Button size="sm" variant="secondary" onClick={cancelDelete}>
                      {t('settings.deleteCancel')}
                    </Button>
                  </div>
                  {deleteStatus === 'wrongPassword' ? (
                    <p role="alert" className="text-retry">
                      {t('settings.deleteWrongPassword')}
                    </p>
                  ) : null}
                  {deleteStatus === 'error' ? (
                    <p role="alert" className="text-retry">
                      {t('settings.deleteError')}
                    </p>
                  ) : null}
                </div>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => setConfirmingDelete(true)}>
                  {t('settings.deleteStart')}
                </Button>
              )}
            </Panel>
          </>
        }
      />
      <PrivacyLink />
    </div>
  );
}
