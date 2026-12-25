import { localize, type LocalizedText } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { useTranslation } from 'react-i18next';

import { Panel } from '../../../shared/ui/Panel';
import { useLevels } from '../../lessons/lesson-hooks';
import type { StaffLevel } from '../../lessons/lessons-api';
import type { Proposal } from '../inbox-api';
import { BothNames } from './BothNames';

type LevelContent = {
  island: string;
  title?: LocalizedText | null;
  contentLanguage?: string | null;
  order?: string[] | null;
};

export function LevelProposal({ proposal }: { proposal: Proposal }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { island, title, contentLanguage, order } = proposal.content as unknown as LevelContent;
  // Contributors may not list levels; they see their own proposal without the comparison.
  const [levels] = useLevels();
  const now = levels.status === 'ready' ? levels.data.filter((l) => l.islandSlug === island) : [];
  const names = (list: StaffLevel[]) => list.map((level) => localize(level.title, language));
  const ordered = (order ?? []).flatMap((id) => now.find((level) => level.id === id) ?? []);
  const after = title ? [...names(now), localize(title, language)] : names(ordered);
  const islandName = now[0] ? localize(now[0].islandName, language) : island;

  return (
    <>
      <Panel title={islandName}>
        {title ? <BothNames name={title} /> : <p>{t('inbox.newOrder')}</p>}
        {contentLanguage ? (
          <p>{t('inbox.teaches', { language: contentLanguage.toUpperCase() })}</p>
        ) : null}
      </Panel>
      {now.length > 0 && proposal.proposal.status === 'open' ? (
        <div className="grid gap-5 sm:grid-cols-2">
          <LevelList title={t('inbox.before')} names={names(now)} />
          <LevelList title={t('inbox.after')} names={after} />
        </div>
      ) : null}
    </>
  );
}

function LevelList({ title, names }: { title: string; names: string[] }) {
  return (
    <Panel title={title}>
      <ol className="list-decimal pl-6">
        {names.map((name, index) => (
          <li key={`${index} ${name}`}>{name}</li>
        ))}
      </ol>
    </Panel>
  );
}
