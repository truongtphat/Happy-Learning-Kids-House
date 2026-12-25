import { Button } from '@dreamylearn/ui';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../../shared/api/use-loadable';
import { Notice } from '../../../shared/ui/Notice';
import { Panel } from '../../../shared/ui/Panel';
import type { StaffResult } from '../../session/staff-call';
import { usePasswordAgain } from '../../session/use-password-again';
import { createPasswordLink, loadPeople, type Person, setPaused } from '../ai-access-api';
import {
  ApproveDialog,
  AreasDialog,
  DeclineDialog,
  PasswordLinkDialog,
  type RunCall,
} from './PersonDialogs';
import { useAreaNames } from './use-area-names';

type Open =
  | { kind: 'approve' | 'decline' | 'areas'; person: Person }
  | { kind: 'link'; person: Person; address: string };

export function PeopleList() {
  const { t } = useTranslation();
  const passwordAgain = usePasswordAgain();
  const [state, reload] = useLoadable(loadPeople);
  const [open, setOpen] = useState<Open>();
  const [errorKey, setErrorKey] = useState<string>();

  function close() {
    setOpen(undefined);
    reload();
  }

  async function act<T>(call: () => Promise<StaffResult<T>>, onDone?: (data: T) => void) {
    const result = await passwordAgain.run(call);
    setErrorKey(result.ok ? undefined : result.errorKey);
    if (result.ok) onDone?.(result.data);
    reload();
  }

  if (state.status === 'loading') return <p role="status">{t('nav.loading')}</p>;
  if (state.status === 'failed') return <Notice tone="error">{t(state.errorKey)}</Notice>;
  const waiting = state.data.filter((person) => person.accessState === 'waiting');
  const others = state.data.filter((person) => person.accessState !== 'waiting');

  function actions(person: Person): ReactNode {
    const isContributor = person.role === 'contributor';
    const isPaused = person.accessState === 'paused';
    if (person.role === 'admin' || person.accessState === 'declined') return null;
    return (
      <>
        <Action
          label={t('aiAccess.people.changeAreas')}
          person={person}
          onClick={() => setOpen({ kind: 'areas', person })}
        />
        <Action
          label={t(isPaused ? 'aiAccess.people.resume' : 'aiAccess.people.pause')}
          person={person}
          onClick={() => void act(() => setPaused(person.id, !isPaused))}
        />
        {isContributor ? (
          <Action
            label={t('aiAccess.people.passwordLink')}
            person={person}
            onClick={() =>
              void act(
                () => createPasswordLink(person.id),
                ({ code }) => setOpen({ kind: 'link', person, address: newPasswordAddress(code) }),
              )
            }
          />
        ) : null}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
      <Panel title={`${t('aiAccess.people.requests')} (${waiting.length})`}>
        {waiting.length > 0 ? (
          <Notice tone="warning">{t('aiAccess.people.emailNotChecked')}</Notice>
        ) : (
          <p>{t('aiAccess.people.nobodyWaits')}</p>
        )}
        <ul className="mt-2">
          {waiting.map((person) => (
            <PersonRow key={person.id} person={person}>
              <Action
                label={t('aiAccess.people.decline')}
                person={person}
                onClick={() => setOpen({ kind: 'decline', person })}
              />
              <Action
                label={t('aiAccess.people.approve')}
                person={person}
                onClick={() => setOpen({ kind: 'approve', person })}
              />
            </PersonRow>
          ))}
        </ul>
      </Panel>
      <Panel title={t('aiAccess.tabs.people')}>
        <ul>
          {others.map((person) => (
            <PersonRow key={person.id} person={person}>
              {actions(person)}
            </PersonRow>
          ))}
        </ul>
      </Panel>
      {open ? <PersonDialog open={open} run={passwordAgain.run} onClose={close} /> : null}
      {passwordAgain.dialog}
    </div>
  );
}

function newPasswordAddress(code: string): string {
  return `${window.location.origin}/new-password#${code}`;
}

function PersonDialog({ open, run, onClose }: { open: Open; run: RunCall; onClose: () => void }) {
  if (open.kind === 'link') return <PasswordLinkDialog address={open.address} onClose={onClose} />;
  const props = { person: open.person, run, onClose };
  if (open.kind === 'approve') return <ApproveDialog {...props} />;
  if (open.kind === 'decline') return <DeclineDialog {...props} />;
  return <AreasDialog {...props} />;
}

function PersonRow({ person, children }: { person: Person; children: ReactNode }) {
  const { t } = useTranslation();
  const areaNames = useAreaNames();
  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-border py-3 first:border-t-0">
      <div className="min-w-0 flex-1 basis-64 break-words">
        <p className="font-bold">{person.name ?? person.email}</p>
        <p className="text-ink-soft">
          {[
            person.name ? person.email : null,
            t(`roles.${person.role}`),
            person.accessState ? t(`aiAccess.states.${person.accessState}`) : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {person.reason ? <p className="whitespace-pre-line">{person.reason}</p> : null}
        <p>
          {t('aiAccess.areasLabel')}:{' '}
          {person.areas.length > 0 ? areaNames(person.areas) : t('aiAccess.noAreas')}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </li>
  );
}

type ActionProps = { label: string; person: Person; onClick: () => void };

function Action({ label, person, onClick }: ActionProps) {
  return (
    <Button
      size="compact"
      variant="secondary"
      aria-label={`${label}: ${person.name ?? person.email ?? ''}`}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}
