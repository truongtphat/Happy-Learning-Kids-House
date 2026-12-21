import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { changeLanguage, type Language, SUPPORTED_LANGUAGES } from '../../../shared/i18n/i18n';
import { setActiveChildId } from '../../progress/active-child';
import { clearAccountLocalData } from '../../progress/clear-account-data';
import { LOCAL_CHILD_ID } from '../../progress/progress-types';
import { getTimeLimitMinutes, setTimeLimitMinutes, TIME_LIMIT_OPTIONS } from '../../time-limit';
import type { ChildProfile } from '../children-api';
import { logout } from '../session';
import { deleteAccount, exportAccount } from './account-api';
import { downloadJson } from './download-json';

type SettingsScreenProps = { child?: ChildProfile; onAccountDeleted: () => void };

type ExportStatus = 'idle' | 'done' | 'error';

type DeleteStatus = 'idle' | 'wrongPassword' | 'error';

const PRIVACY_URL = import.meta.env.VITE_PRIVACY_URL;

export function SettingsScreen({ child, onAccountDeleted }: SettingsScreenProps) {
  const { t, i18n } = useTranslation();
  const [savedForChildId, setSavedForChildId] = useState<string>();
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

  function chooseTimeLimit(value: string) {
    if (!child) return;
    setTimeLimitMinutes(child.id, Number(value));
    setSavedForChildId(child.id);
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
      await setActiveChildId(LOCAL_CHILD_ID);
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
    <div className="flex flex-col gap-8">
      <h2 className="font-heading text-2xl">{t('settings.title')}</h2>

      <section className="flex flex-col gap-3">
        <h3 id="settings-language" className="font-heading text-xl">
          {t('settings.language')}
        </h3>
        <select
          aria-labelledby="settings-language"
          className="min-h-11 rounded-md border border-border px-3"
          value={i18n.language}
          onChange={(event) => void changeLanguage(event.target.value as Language)}
        >
          {SUPPORTED_LANGUAGES.map((language) => (
            <option key={language} value={language}>
              {t(`children.languageNames.${language}`)}
            </option>
          ))}
        </select>
      </section>

      {child ? (
        <section className="flex flex-col gap-3">
          <h3 id="settings-time-limit" className="font-heading text-xl">
            {t('settings.timeLimit')}
          </h3>
          <p className="text-ink-soft">{t('settings.timeLimitHelp')}</p>
          <select
            aria-labelledby="settings-time-limit"
            className="min-h-11 rounded-md border border-border px-3"
            value={getTimeLimitMinutes(child.id)}
            onChange={(event) => chooseTimeLimit(event.target.value)}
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
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <h3 className="font-heading text-xl">{t('settings.dataTitle')}</h3>
        <Button variant="secondary" onClick={() => void runExport()} disabled={exporting}>
          {t('settings.export')}
        </Button>
        {exportStatus === 'done' ? <p role="status">{t('settings.exportDone')}</p> : null}
        {exportStatus === 'error' ? <p role="alert">{t('settings.exportError')}</p> : null}
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="font-heading text-xl">{t('settings.deleteTitle')}</h3>
        {confirmingDelete ? (
          <div className="flex flex-col gap-4">
            <p>{t('settings.deleteWarning')}</p>
            <label className="flex flex-col gap-2">
              {t('settings.deletePassword')}
              <input
                type="password"
                autoComplete="current-password"
                className="min-h-11 rounded-md border border-border px-3"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => void confirmDelete()} disabled={password === '' || deleting}>
                {t('settings.deleteConfirm')}
              </Button>
              <Button variant="secondary" onClick={cancelDelete}>
                {t('settings.deleteCancel')}
              </Button>
            </div>
            {deleteStatus === 'wrongPassword' ? (
              <p role="alert">{t('settings.deleteWrongPassword')}</p>
            ) : null}
            {deleteStatus === 'error' ? <p role="alert">{t('settings.deleteError')}</p> : null}
          </div>
        ) : (
          <Button variant="ghost" onClick={() => setConfirmingDelete(true)}>
            {t('settings.deleteStart')}
          </Button>
        )}
      </section>

      {PRIVACY_URL ? (
        <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="underline">
          {t('settings.privacy')}
        </a>
      ) : null}
    </div>
  );
}
