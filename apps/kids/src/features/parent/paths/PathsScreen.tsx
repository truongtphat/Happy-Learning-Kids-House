import { Button } from '@dreamylearn/ui';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useCatalog } from '../../packs';
import type { CallResult } from '../call-api';
import type { ChildProfile } from '../children-api';
import { MAX_PATHS } from './path-draft';
import { PathCard } from './PathCard';
import { PathEditor } from './PathEditor';
import { deletePath, givePath, type LearningPath, listPaths } from './paths-api';

type PathsScreenProps = {
  children: ChildProfile[];
  onUnsavedChange: (unsaved: boolean) => void;
};

type Editing = { path?: LearningPath };

export function PathsScreen({ children, onUnsavedChange }: PathsScreenProps) {
  const { t } = useTranslation();
  const catalog = useCatalog();
  const [paths, setPaths] = useState<LearningPath[]>();
  const [errorKey, setErrorKey] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Editing>();

  const showResult = useCallback((result: CallResult<LearningPath[]>) => {
    if (result.ok) setPaths(result.data);
    setErrorKey(result.ok ? undefined : result.errorKey);
  }, []);

  useEffect(() => {
    void listPaths().then(showResult);
  }, [showResult]);

  async function reload() {
    showResult(await listPaths());
  }

  async function change(action: () => Promise<CallResult<unknown>>) {
    setBusy(true);
    const result = await action();
    if (result.ok) await reload();
    else setErrorKey(result.errorKey);
    setBusy(false);
  }

  if (editing && catalog.status === 'ready') {
    return (
      <PathEditor
        catalog={catalog.value}
        path={editing.path}
        onUnsavedChange={onUnsavedChange}
        onCancel={() => setEditing(undefined)}
        onSaved={() => {
          setEditing(undefined);
          void reload();
        }}
      />
    );
  }

  const failedToLoad = (!paths && errorKey) || catalog.status === 'error';
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h2 className="font-heading text-2xl font-semibold md:text-3xl">{t('paths.title')}</h2>
        <p className="max-w-3xl text-ink-soft">{t('paths.intro')}</p>
      </div>
      {errorKey || catalog.status === 'error' ? (
        <p role="alert" className="text-retry">
          {t(errorKey ?? 'account.errors.generic')}
        </p>
      ) : null}
      {failedToLoad ? (
        <Button
          size="sm"
          variant="secondary"
          className="self-start"
          onClick={() => {
            if (catalog.status === 'error') catalog.reload();
            void reload();
          }}
        >
          {t('common.retry')}
        </Button>
      ) : null}
      {!paths && !errorKey ? <p>{t('account.loading')}</p> : null}
      {paths?.length === 0 ? <p>{t('paths.empty')}</p> : null}
      <ul className="grid items-start gap-5 min-[900px]:grid-cols-2">
        {(paths ?? []).map((path) => (
          <li key={path.id}>
            <PathCard
              path={path}
              children={children}
              pathOf={(childId) => paths?.find(({ childIds }) => childIds.includes(childId))}
              busy={busy}
              onGive={(childId, pathId) => void change(() => givePath(childId, pathId))}
              onEdit={() => setEditing({ path })}
              onDelete={() => void change(() => deletePath(path))}
            />
          </li>
        ))}
      </ul>
      {paths && paths.length >= MAX_PATHS ? <p>{t('paths.limit')}</p> : null}
      {paths && paths.length < MAX_PATHS ? (
        <Button
          size="sm"
          variant={paths.length > 0 ? 'secondary' : 'primary'}
          className="self-start"
          disabled={busy || catalog.status !== 'ready'}
          onClick={() => setEditing({})}
        >
          {t('paths.new')}
        </Button>
      ) : null}
    </section>
  );
}
