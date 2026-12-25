import { Button, Icon } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/** `name` says what is copied, for people who do not see the text next to it. */
export function CopyButton({ text, name }: { text: string; name: string }) {
  const { t } = useTranslation();
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      // No permission: the text is on the screen and can be selected by hand.
      setState('failed');
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <Button
        size="compact"
        variant="secondary"
        aria-label={`${t('common.copy')}: ${name}`}
        icon={state === 'copied' ? <Icon name="check" /> : undefined}
        onClick={() => void copy()}
      >
        {t('common.copy')}
      </Button>
      <span role="status">
        {state === 'copied' ? t('common.copied') : null}
        {state === 'failed' ? t('common.copyFailed') : null}
      </span>
    </span>
  );
}
