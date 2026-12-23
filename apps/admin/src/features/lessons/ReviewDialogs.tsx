import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { INPUT_CLASSES } from '../../shared/ui/input-classes';

const MAX_NOTE_LENGTH = 2000;

type PublishDialogProps = { onConfirm: () => void; onCancel: () => void };

export function PublishDialog({ onConfirm, onCancel }: PublishDialogProps) {
  const { t } = useTranslation();
  return (
    <ConfirmDialog
      title={t('editor.review.publishTitle')}
      confirmLabel={t('lessons.actions.publish')}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <p>{t('editor.review.publishText')}</p>
    </ConfirmDialog>
  );
}

type SendBackDialogProps = { onConfirm: (note: string) => void; onCancel: () => void };

export function SendBackDialog({ onConfirm, onCancel }: SendBackDialogProps) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  return (
    <ConfirmDialog
      title={t('editor.review.noteTitle')}
      confirmLabel={t('common.send')}
      confirmDisabled={note.trim() === ''}
      onConfirm={() => onConfirm(note.trim())}
      onCancel={onCancel}
    >
      <label className="flex flex-col gap-2">
        {t('lessons.noteLabel')}
        <textarea
          className={`${INPUT_CLASSES} min-h-28`}
          maxLength={MAX_NOTE_LENGTH}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
    </ConfirmDialog>
  );
}
