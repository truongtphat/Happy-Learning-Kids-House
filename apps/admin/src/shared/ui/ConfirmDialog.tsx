import { Button } from '@dreamylearn/ui';
import type { FormEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Dialog } from './Dialog';

type ConfirmDialogProps = {
  title: string;
  confirmLabel: string;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
};

export function ConfirmDialog({
  title,
  confirmLabel,
  confirmDisabled = false,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const { t } = useTranslation();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmDisabled) onConfirm();
  }

  return (
    <Dialog title={title} onClose={onCancel}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {children}
        <div className="flex flex-wrap justify-end gap-3">
          <Button size="compact" variant="secondary" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button size="compact" type="submit" disabled={confirmDisabled}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
