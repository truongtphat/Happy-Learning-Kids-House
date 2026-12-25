import { useLanguage } from '@dreamylearn/language/i18n';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../shared/api/use-loadable';
import { useDateFormat } from '../../shared/i18n/use-date-format';
import { FilterButtons } from '../../shared/ui/FilterButtons';
import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { LinkButton } from '../../shared/ui/LinkButton';
import { Notice } from '../../shared/ui/Notice';
import { Panel } from '../../shared/ui/Panel';
import { useSession } from '../session/session';
import { listInboxLessons, listProposals } from './inbox-api';
import {
  EVERYTHING,
  filterItems,
  type InboxItem,
  kindsIn,
  peopleIn,
  toInboxItems,
} from './inbox-items';
import { MadeWith } from './MadeWith';

export function InboxScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const session = useSession();
  // Contributors decide nothing: they follow what became of all their work.
  const isOwnWork = session.status === 'signedIn' && session.role === 'contributor';
  const load = useCallback(async () => {
    const [lessons, proposals] = await Promise.all([
      listInboxLessons(),
      listProposals(isOwnWork ? undefined : 'open'),
    ]);
    if (!lessons.ok) return lessons;
    if (!proposals.ok) return proposals;
    return { ok: true as const, data: { lessons: lessons.data, proposals: proposals.data } };
  }, [isOwnWork]);
  const [state] = useLoadable(load);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <div>
        <h1 className="font-heading text-2xl font-semibold">{t('inbox.title')}</h1>
        <p className="text-ink-soft">{t(isOwnWork ? 'inbox.introOwn' : 'inbox.intro')}</p>
      </div>
      {state.status === 'loading' ? <p role="status">{t('nav.loading')}</p> : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {state.status === 'ready' ? (
        <InboxList
          items={toInboxItems(state.data.lessons, state.data.proposals, language)}
          isOwnWork={isOwnWork}
        />
      ) : null}
    </div>
  );
}

function InboxList({ items, isOwnWork }: { items: InboxItem[]; isOwnWork: boolean }) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState(EVERYTHING);
  const kinds = kindsIn(items);
  const people = peopleIn(items);
  const shown = filterItems(items, filter);

  if (items.length === 0) {
    return (
      <Panel>
        <p>{t(isOwnWork ? 'inbox.emptyOwn' : 'inbox.empty')}</p>
      </Panel>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {kinds.length > 1 ? (
          <FilterButtons
            label={t('inbox.kind')}
            value={filter.kind}
            onChange={(kind) => setFilter({ ...filter, kind })}
            options={['', ...kinds].map((kind) => ({
              value: kind,
              label: kind === '' ? t('common.all') : t(`inbox.kinds.${kind}`),
              count: filterItems(items, { ...filter, kind }).length,
            }))}
          />
        ) : null}
        {people.length > 1 ? (
          <label className="flex items-center gap-2">
            {t('inbox.person')}
            <select
              className={INPUT_CLASSES}
              value={filter.person}
              onChange={(event) => setFilter({ ...filter, person: event.target.value })}
            >
              <option value="">{t('common.all')}</option>
              {people.map((person) => (
                <option key={person}>{person}</option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <Panel>
        {shown.length === 0 ? <p>{t('inbox.nothingHere')}</p> : null}
        <ul>
          {shown.map((item) => (
            <InboxRow key={item.key} item={item} isOwnWork={isOwnWork} />
          ))}
        </ul>
      </Panel>
    </>
  );
}

function InboxRow({ item, isOwnWork }: { item: InboxItem; isOwnWork: boolean }) {
  const { t } = useTranslation();
  const formatDate = useDateFormat();
  const action = t(isOwnWork ? 'common.open' : 'common.review');

  return (
    <li className="flex flex-wrap items-center gap-4 border-t border-border py-3 first:border-t-0">
      <div className="min-w-0 flex-1 basis-72">
        <p className="font-bold break-words">{item.title}</p>
        <p className="text-ink-soft">
          {t(`inbox.kinds.${item.kind}`)}
          {isOwnWork ? ` · ${t(`inbox.states.${item.state}`)}` : null}
          {item.at ? ` · ${formatDate(item.at)}` : null}
        </p>
        <p className="break-words text-ink-soft">
          <MadeWith tool={item.tool} person={isOwnWork ? undefined : item.person} />
        </p>
        {isOwnWork && item.note ? (
          <p className="break-words">{t('inbox.noteForYou', { note: item.note })}</p>
        ) : null}
      </div>
      <LinkButton to={item.to} aria-label={`${action}: ${item.title}`}>
        {action}
      </LinkButton>
    </li>
  );
}
