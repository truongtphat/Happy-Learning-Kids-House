import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import type { SceneDraft, SceneFriend } from '@dreamylearn/lesson-schema';
import { Button, Icon, ToolIcon } from '@dreamylearn/ui';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import { IconButton } from '../../../shared/ui/IconButton';
import { Notice } from '../../../shared/ui/Notice';
import { useUnsavedChangesGuard } from '../../editor/use-unsaved-changes-guard';
import type { MediaAsset } from '../../media/media-api';
import { mediaFileName, mediaName, suggestedName } from '../../media/media-name';
import { createPictureLoader } from '../../preview/preview-pictures';
import { SceneStateBadge } from '../list/SceneStateBadge';
import { readSceneContent } from '../scene-content';
import {
  createScene,
  getScene,
  saveSceneDraft,
  type SceneDetail,
  type SceneName,
} from '../scenes-api';
import { SceneFrame, type ScreenSize } from './canvas/SceneFrame';
import type { AutosaveState } from './logic/scene-autosave';
import { addFriend, setBackground, setCrossing } from './logic/scene-ops';
import { useSceneAutosave } from './logic/use-scene-autosave';
import { useSceneHistory } from './logic/use-scene-history';
import { FriendPanel } from './panels/FriendPanel';
import { OutfitPanel } from './panels/OutfitPanel';
import { PicturePanel } from './panels/PicturePanel';
import { PicturePicker } from './panels/PicturePicker';
import { ScenePanel } from './panels/ScenePanel';
import { useUndoKeys } from './use-undo-keys';

export type OpenScene = {
  detail: SceneDetail;
  content: SceneDraft;
  /** The media library: names, sizes and what can be chosen. */
  pictures: MediaAsset[];
};

/** What is saved and undone together. */
type Edited = { content: SceneDraft; name: SceneName };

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
  const { detail } = opened;
  const [pictures, setPictures] = useState(opened.pictures);
  const [first] = useState<Edited>(() => ({ content: opened.content, name: detail.name }));
  const history = useSceneHistory(first);
  const { value: edited, change, endGesture, cancelGesture } = history;
  const [state, setState] = useState(detail.state);
  const { state: saving, accept } = useSceneAutosave(
    edited,
    { value: first, draftUpdatedAt: detail.draftUpdatedAt },
    async (value, draftUpdatedAt) => {
      const result = await saveSceneDraft(detail.id, { ...value, draftUpdatedAt });
      if (result.ok) setState(result.data.state);
      return result;
    },
  );
  const [selectedId, setSelectedId] = useState<string>();
  const [size, setSize] = useState<ScreenSize>('wide');
  const [picking, setPicking] = useState<Picking>();
  const [errorKey, setErrorKey] = useState<string>();
  const [copyId, setCopyId] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [loadPictures] = useState(createPictureLoader);
  const kidsOrigin = import.meta.env.VITE_KIDS_ORIGIN ?? '';
  useUnsavedChangesGuard(saving.status !== 'saved');
  useUndoKeys(history.undo, history.redo);

  const changeScene = useCallback(
    (update: (scene: SceneDraft) => SceneDraft, gesture?: string) =>
      change((current) => {
        const content = update(current.content);
        return content === current.content ? current : { ...current, content };
      }, gesture),
    [change],
  );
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

  async function loadNewer() {
    setBusy(true);
    setErrorKey(undefined);
    const result = await getScene(detail.id);
    setBusy(false);
    const content = result.ok ? readSceneContent(result.data) : undefined;
    if (!result.ok || !content) {
      setErrorKey(result.ok ? 'errors.generic' : result.errorKey);
      return;
    }
    const newer = { content, name: result.data.name };
    accept(newer, result.data.draftUpdatedAt);
    history.reset(newer);
    setState(result.data.state);
  }

  async function keepMine() {
    setBusy(true);
    setErrorKey(undefined);
    const copy = await createScene(edited.name);
    const saved = copy.ok
      ? await saveSceneDraft(copy.data.id, {
          ...edited,
          draftUpdatedAt: copy.data.draftUpdatedAt,
        })
      : copy;
    setBusy(false);
    if (!saved.ok) {
      setErrorKey(saved.errorKey);
      return;
    }
    accept(edited, detail.draftUpdatedAt);
    setCopyId(saved.data.id);
  }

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
          <SceneStateBadge state={state} />
        </div>
        <p role="status" className="text-ink-soft">
          {t(SAVE_TEXTS[saving.status])}
        </p>
        <div className="ml-auto flex gap-1">
          <IconButton
            label={t('scenes.undo')}
            icon={<Icon name="undo" />}
            disabled={!history.canUndo}
            onClick={history.undo}
          />
          <IconButton
            label={t('scenes.redo')}
            icon={<ToolIcon name="redo" />}
            disabled={!history.canRedo}
            onClick={history.redo}
          />
        </div>
      </header>
      {saving.status === 'conflict' ? (
        <Notice tone="warning">
          <p>{t('scenes.changedElsewhere')}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button size="compact" disabled={busy} onClick={() => void loadNewer()}>
              {t('scenes.conflict.loadNewer')}
            </Button>
            <Button
              size="compact"
              variant="secondary"
              disabled={busy}
              onClick={() => void keepMine()}
            >
              {t('scenes.conflict.keepMine')}
            </Button>
          </div>
        </Notice>
      ) : null}
      {saving.status === 'failed' ? <Notice tone="error">{t(saving.errorKey)}</Notice> : null}
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
      <div className="grid items-start gap-5 min-[1200px]:grid-cols-[minmax(0,1fr)_21rem]">
        {kidsOrigin ? (
          <SceneFrame
            kidsOrigin={kidsOrigin}
            scene={edited.content}
            size={size}
            onSize={setSize}
            selectedId={selectedId}
            nameOf={nameOf}
            loadPictures={loadPictures}
            change={changeScene}
            endGesture={endGesture}
            cancelGesture={cancelGesture}
            select={setSelectedId}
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
            </>
          )}
        </div>
      </div>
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
