import { Icon, ToolIcon } from '@dreamylearn/ui';
import type { ReactNode } from 'react';

type NoticeTone = 'success' | 'warning' | 'error';

const TONE_CLASSES: Record<NoticeTone, string> = {
  success: 'bg-success-soft',
  warning: 'bg-retry-soft',
  error: 'bg-retry-soft',
};

export function Notice({ tone, children }: { tone: NoticeTone; children: ReactNode }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl px-4 py-3 text-ink ${TONE_CLASSES[tone]}`}
    >
      {tone === 'success' ? <Icon name="check" /> : <ToolIcon name="warn" />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
