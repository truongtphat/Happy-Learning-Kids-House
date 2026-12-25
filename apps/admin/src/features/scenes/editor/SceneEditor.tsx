import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import type { SceneFriend } from '@dreamylearn/lesson-schema';
import { Button, Icon, ToolIcon } from '@dreamylearn/ui';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import { IconButton } from '../../../shared/ui/IconButton';
import { Notice } from '../../../shared/ui/Notice';
import { useUnsavedChangesGuard } from '../../editor/use-unsaved-changes-guard';
import { mediaFileName, mediaName, suggestedName } from '../../media/media-name';
import { createPictureLoader } from '../../preview/preview-pictures';
import { SceneStateBadge } from '../list/SceneStateBadge';
import { SceneFrame } from './canvas/SceneFrame';
import type { ScreenSize } from './canvas/screen-sizes';
import type { AutosaveState } from './logic/scene-autosave';
import { addFriend, setBackground, setCrossing } from './logic/scene-ops';
import { FriendPanel } from './panels/FriendPanel';
import { OutfitPanel } from './panels/OutfitPanel';
import { PicturePanel } from './panels/PicturePanel';
import { PicturePicker } from './panels/PicturePicker';
import { ScenePanel } from './panels/ScenePanel';
import { PublishDialog } from './publish/PublishDialog';
import { VersionList } from './publish/VersionList';
import { type OpenScene, useSceneDocument } from './use-scene-document';
import { useUndoKeys } from './use-undo-keys';

type Picking = 'background' | 'crossing' | 'friend';
const PICKING_TITLES: Record<Picking, string> = {
  background: 'scenes.panel.chooseBackground',
  crossing: 'scenes.cheer.crossing',
  friend: 'scenes.pictures.addFriend',
};

const SAVE_TEXTS: Record<AutosaveState['status'], string> = {
  saved: 'scenes.saved',
  saving: 'scenes.saving',
  retrying: 'scenes.notSaved',
  conflict: 'editor.state.unsaved',
  failed: 'editor.state.unsaved',
};

export function SceneEditor({ opened }: { opened: OpenScene }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const navigate = useNavigate();
  const scene = useSceneDocument(opened);
  const { edited, change, changeScene, endGesture, cancelGesture, published, saving, busy } = scene;
  const [pictures, setPictures] = useState(opened.pictures);
  const [selectedId, setSelectedId] = useState<string>();
  const [size, setSize] = useState<ScreenSize>('wide');
  const [picking, setPicking] = useState<Picking>();
  const [isPublishing, setIsPublishing] = useState(false);
  const [wasPublished, setWasPublished] = useState(false);
  const [copyId, setCopyId] = useState<string>();
  const [loadPictures] = useState(createPictureLoader);
  const kidsOrigin = import.meta.env.VITE_KIDS_ORIGIN ?? '';
  useUnsavedChangesGuard(saving.status !== 'saved');
  useUndoKeys(scene.undo, scene.redo);

  const pictureName = useCallback(
    (file: string) => {
      const asset = pictures.find((picture) => mediaFileName(picture) === file);
      return asset ? mediaName(asset) : suggestedName(file);
    },
    [pictures],
  );
  const nameOf = useCallback(({ image }: SceneFriend) => pictureName(image), [pictureName]);
  const selected = edited.content.friends.find(({ id }) => id === selectedId);

  function choosePicture(file: string) {
    if (picking === 'background') changeScene((scene) => setBackground(scene, file));
    if (picking === 'crossing') changeScene((scene) => setCrossing(scene, file));
    if (picking === 'friend') {
      const next = addFriend(edited.content, file);
      changeScene(() => next);
      setSelectedId(next.friends.at(-1)?.id);
    }
    setPicking(undefined);
  }

  // Only once nothing is unsaved here, or the page would ask before leaving.
  useEffect(() => {
    if (copyId && saving.status === 'saved') void navigate(`/scenes/${copyId}`);
  }, [copyId, saving.status, navigate]);

  return (
    <div className="mx-auto flex max-w-[100rem] flex-col gap-4">
      <header className="flex flex-wrap items-center gap-3">
        <Link
          to="/scenes"
          aria-label={t('scenes.title')}
          title={t('scenes.title')}
          className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-surface-muted focus-visible:outline-3 focus-visible:outline-primary"
        >
          <Icon name="back" />
        </Link>
        <h1 className="font-heading text-2xl font-semibold break-words">
          {localize(edited.name, language)}
        </h1>
        <div>
          <SceneStateBadge state={published.state} />
        </div>
        <p role="status" className="text-ink-soft">
          {t(SAVE_TEXTS[saving.status])}
        </p>
        <div className="ml-auto flex gap-1">
          <IconButton
            label={t('scenes.undo')}
            icon={<Icon name="undo" />}
            disabled={!scene.canUndo}
            onClick={scene.undo}
          />
          <IconButton
            label={t('scenes.redo')}
            icon={<ToolIcon name="redo" />}
            disabled={!scene.canRedo}
            onClick={scene.redo}
          />
          <Button
            size="compact"
            className="ml-2"
            disabled={!kidsOrigin || busy || saving.status === 'conflict'}
            onClick={() => setIsPublishing(true)}
          >
            {t('scenes.publish')}
          </Button>
        </div>
      </header>
      {saving.status === 'conflict' ? (
        <Notice tone="warning">
          <p>{t('scenes.changedElsewhere')}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button size="compact" disabled={busy} onClick={() => void scene.loadNewer()}>
              {t('scenes.conflict.loadNewer')}
            </Button>
            <Button
              size="compact"
              variant="secondary"
              disabled={busy}
              onClick={() => void scene.keepMine().then(setCopyId)}
            >
              {t('scenes.conflict.keepMine')}
            </Button>
          </div>
        </Notice>
      ) : null}
      {saving.status === 'failed' ? <Notice tone="error">{t(saving.errorKey)}</Notice> : null}
      {scene.errorKey ? <Notice tone="error">{t(scene.errorKey)}</Notice> : null}
      {wasPublished && published.state === 'published' ? (
        <Notice tone="success">
          {t('scenes.state.published')}. {t('scenes.reachesChildren')}
        </Notice>
      ) : null}
      <div className="grid items-start gap-5 min-[1200px]:grid-cols-[minmax(0,1fr)_21rem]">
        {kidsOrigin ? (
          <SceneFrame
            kidsOrigin={kidsOrigin}
            scene={edited.content}
            size={size}
            onSize={setSize}
            nameOf={nameOf}
            loadPictures={loadPictures}
            handles={{
              selectedId,
              change: changeScene,
              endGesture,
              cancelGesture,
              select: setSelectedId,
            }}
          />
        ) : (
          <Notice tone="warning">{t('scenes.needsKidsAddress')}</Notice>
        )}
        <div className="flex flex-col gap-4">
          {selected ? (
            <FriendPanel
              key={selected.id}
              scene={edited.content}
              friend={selected}
              name={nameOf(selected)}
              screen={size === 'wide' ? 'wide' : 'phone'}
              change={changeScene}
              endGesture={endGesture}
              select={setSelectedId}
            />
          ) : (
            <>
              <PicturePanel
                scene={edited.content}
                pictures={pictures}
                change={changeScene}
                onChooseBackground={() => setPicking('background')}
                onAddFriend={() => setPicking('friend')}
              />
              <OutfitPanel outfit={edited.content.outfit} change={changeScene} />
              <ScenePanel
                scene={edited.content}
                name={edited.name}
                onName={(name) => change((current) => ({ ...current, name }), 'name')}
                change={changeScene}
                pictureName={pictureName}
                onChooseCrossing={() => setPicking('crossing')}
              />
              <VersionList
                versions={published.versions}
                busy={busy}
                onUseAgain={(version) => void scene.useVersionAgain(version)}
              />
            </>
          )}
        </div>
      </div>
      {isPublishing ? (
        <PublishDialog
          kidsOrigin={kidsOrigin}
          scene={edited.content}
          name={edited.name}
          usedBy={opened.detail.usedBy}
          pictures={pictures}
          pictureName={pictureName}
          loadPictures={loadPictures}
          publish={scene.publish}
          onPublished={() => {
            setIsPublishing(false);
            setWasPublished(true);
          }}
          onShow={({ friendId, size: checkedSize }) => {
            setIsPublishing(false);
            setSelectedId(friendId);
            if (checkedSize) setSize(checkedSize);
          }}
          onClose={() => setIsPublishing(false)}
        />
      ) : null}
      {picking ? (
        <PicturePicker
          title={t(PICKING_TITLES[picking])}
          use={picking === 'background' ? 'background' : 'friend'}
          pictures={pictures}
          onUploaded={(picture) => setPictures((known) => [picture, ...known])}
          onChoose={choosePicture}
          onClose={() => setPicking(undefined)}
        />
      ) : null}
    </div>
  );
}
