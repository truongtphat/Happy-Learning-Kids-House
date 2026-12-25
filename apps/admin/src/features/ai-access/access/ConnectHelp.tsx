import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { CopyButton } from '../../../shared/ui/CopyButton';
import { Panel } from '../../../shared/ui/Panel';
import { claudeCommand, codexCommands, mcpAddress } from './connect-commands';

export function ConnectHelp() {
  const { t } = useTranslation();
  return (
    <Panel title={t('aiAccess.help.title')}>
      <div className="flex flex-col gap-5">
        <Tool name="Claude Code">
          <Command text={claudeCommand()} name="Claude Code" />
          <p>{t('aiAccess.help.claudeCode')}</p>
        </Tool>
        <Tool name="Codex">
          <Command text={codexCommands()} name="Codex" />
          <p>{t('aiAccess.help.codex')}</p>
        </Tool>
        <Tool name={t('aiAccess.help.claudeWeb')}>
          <Command text={mcpAddress()} name={t('aiAccess.help.claudeWeb')} />
          <p>{t('aiAccess.help.claudeWebSteps')}</p>
        </Tool>
      </div>
    </Panel>
  );
}

function Tool({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-bold">{name}</h3>
      {children}
    </section>
  );
}

function Command({ text, name }: { text: string; name: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <pre className="min-w-0 flex-1 whitespace-pre-wrap wrap-anywhere rounded-xl bg-surface-muted px-4 py-3">
        <code>{text}</code>
      </pre>
      <CopyButton text={text} name={name} />
    </div>
  );
}
