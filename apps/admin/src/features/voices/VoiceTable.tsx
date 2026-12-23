import { Button, Icon, ToolIcon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { languageName } from '../../shared/i18n/language-name';
import { ListenButton } from '../../shared/ui/ListenButton';
import type { Voice } from './voices-api';

const HEAD = 'px-4 py-2 text-left font-normal';
const CELL =
  'border-t border-border px-4 py-2 text-left align-middle font-normal max-sm:border-t-0 max-sm:py-1';

type VoiceTableProps = {
  voices: Voice[];
  canEdit: boolean;
  onEdit: (voice: Voice) => void;
  onDeactivate: (voice: Voice) => void;
};

export function VoiceTable({ voices, canEdit, onEdit, onDeactivate }: VoiceTableProps) {
  const { t, i18n } = useTranslation();
  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card">
      <table className="w-full border-separate border-spacing-0">
        <thead className="text-ink-soft max-sm:sr-only">
          <tr>
            {['name', 'locale', 'kind', 'accent', 'status'].map((column) => (
              <th key={column} scope="col" className={HEAD}>
                {t(`voices.columns.${column}`)}
              </th>
            ))}
            <th scope="col" className={HEAD}>
              <span className="sr-only">{t('voices.columns.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {voices.map((voice) => (
            <tr
              key={voice.id}
              className="max-sm:flex max-sm:flex-wrap max-sm:border-t max-sm:border-border max-sm:py-2"
            >
              <th scope="row" className={`${CELL} max-sm:basis-full`}>
                <span className="font-bold">{voice.name}</span>
              </th>
              <td className={CELL}>{languageName(voice.locale, i18n.language)}</td>
              <td className={CELL}>{t(`voices.kinds.${voice.kind}`)}</td>
              <td className={`${CELL} max-sm:empty:hidden`}>{voice.accent}</td>
              <td className={CELL}>
                <span className="inline-flex items-center gap-2">
                  {voice.active ? (
                    <Icon name="check" size={18} />
                  ) : (
                    <ToolIcon name="close" size={18} />
                  )}
                  {voice.active ? t('voices.active') : t('voices.inactive')}
                </span>
              </td>
              <td className={`${CELL} max-sm:basis-full`}>
                <span className="flex flex-wrap gap-2 sm:justify-end">
                  {voice.sampleUrl ? (
                    <ListenButton
                      name={voice.name}
                      openSource={() => Promise.resolve({ url: voice.sampleUrl ?? '' })}
                    />
                  ) : null}
                  {canEdit ? (
                    <Button
                      size="compact"
                      variant="secondary"
                      aria-label={t('voices.editNamed', { name: voice.name })}
                      onClick={() => onEdit(voice)}
                    >
                      {t('voices.edit')}
                    </Button>
                  ) : null}
                  {canEdit && voice.active ? (
                    <Button
                      size="compact"
                      variant="ghost"
                      aria-label={t('voices.deactivateNamed', { name: voice.name })}
                      onClick={() => onDeactivate(voice)}
                    >
                      {t('voices.deactivate')}
                    </Button>
                  ) : null}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
