import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FilterButtons } from '../../shared/ui/FilterButtons';
import { Notice } from '../../shared/ui/Notice';
import { useUnsavedChangesGuard } from '../editor/use-unsaved-changes-guard';
import { getMediaFile } from '../media/media-api';
import { openColoringPreview } from '../preview/open-preview';
import { useSession } from '../session/session';
import type { StaffResult } from '../session/staff-call';
import { AddPictures } from './AddPictures';
import {
  type ArtCorner,
  type ColoringPicture,
  type CrayonKit,
  getArtCorner,
  publishArtCorner,
  saveKit,
} from './art-corner-api';
import { Crayons } from './Crayons';
import { PictureList } from './PictureList';
import { PublishBar } from './PublishBar';
import { unpublishedChanges } from './unpublished-changes';

export type SaveChange = (call: () => Promise<StaffResult<unknown>>) => Promise<boolean>;

const TABS = ['pictures', 'crayons'] as const;

export function ArtCornerScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const isAdmin = session.status === 'signedIn' && session.role === 'admin';
  const { corner, errorKey, busy, load, save } = useArtCorner(isAdmin);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <h1 className="font-heading text-2xl font-semibold">{t('artCorner.title')}</h1>
      {isAdmin ? null : <p>{t('artCorner.adminsOnly')}</p>}
      {isAdmin && !corner && !errorKey ? <p role="status">{t('nav.loading')}</p> : null}
      {corner ? (
        <ArtCornerEditor corner={corner} busy={busy} onSave={save} onReload={load} />
      ) : null}
      {errorKey ? (
        <div className="sticky bottom-4">
          <Notice tone="error">{t(errorKey)}</Notice>
        </div>
      ) : null}
    </div>
  );
}

function useArtCorner(isAllowed: boolean) {
  const [corner, setCorner] = useState<ArtCorner>();
  const [errorKey, setErrorKey] = useState<string>();
  const [busy, setBusy] = useState(false);

  function show(result: StaffResult<ArtCorner>) {
    if (result.ok) setCorner(result.data);
    else setErrorKey(result.errorKey);
  }

  async function load() {
    show(await getArtCorner());
  }

  useEffect(() => {
    if (isAllowed) void getArtCorner().then(show);
  }, [isAllowed]);

  /** Reads everything again afterwards, also after an error: someone else may have changed it. */
  const save: SaveChange = async (call) => {
    setBusy(true);
    setErrorKey(undefined);
    const result = await call();
    await load();
    if (!result.ok) setErrorKey(result.errorKey);
    setBusy(false);
    return result.ok;
  };

  return { corner, errorKey, busy, load, save };
}

type ArtCornerEditorProps = {
  corner: ArtCorner;
  busy: boolean;
  onSave: SaveChange;
  onReload: () => Promise<void>;
};

function ArtCornerEditor({ corner, busy, onSave, onReload }: ArtCornerEditorProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<(typeof TABS)[number]>('pictures');
  const [draft, setDraft] = useState<CrayonKit>();
  const kit = draft ?? { boxes: corner.boxes, sizes: corner.sizes };
  const kidsOrigin = import.meta.env.VITE_KIDS_ORIGIN ?? '';
  useUnsavedChangesGuard(draft !== undefined);

  function tryPicture({ name, mediaId }: ColoringPicture) {
    openColoringPreview(kidsOrigin, async () => {
      const lines = await getMediaFile(mediaId);
      const boxes = kit.boxes.filter((box) => box.shown);
      return { name, lines: lines.ok ? lines.data : undefined, boxes, sizes: kit.sizes };
    });
  }

  return (
    <>
      <PublishBar
        changes={unpublishedChanges(corner)}
        hasUnsavedCrayons={draft !== undefined}
        busy={busy}
        onPublish={() => void onSave(publishArtCorner)}
      />
      <div className="self-start">
        <FilterButtons
          label={t('artCorner.title')}
          options={TABS.map((value) => ({ value, label: t(`artCorner.tabs.${value}`) }))}
          value={tab}
          onChange={setTab}
        />
      </div>
      {tab === 'pictures' ? (
        <>
          <PictureList
            pictures={corner.pictures}
            busy={busy}
            onSave={onSave}
            onTry={kidsOrigin ? tryPicture : undefined}
          />
          <AddPictures onAdded={() => void onReload()} />
        </>
      ) : (
        <Crayons
          kit={kit}
          hasChanges={draft !== undefined}
          busy={busy}
          onChange={setDraft}
          onSave={() =>
            void onSave(() => saveKit(kit)).then((isSaved) => {
              if (isSaved) setDraft(undefined);
            })
          }
        />
      )}
    </>
  );
}
