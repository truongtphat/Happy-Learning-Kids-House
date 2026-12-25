import { useLanguage } from '@dreamylearn/language/i18n';
import type { SceneFriend } from '@dreamylearn/lesson-schema';
import type { SceneDraft } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FilterButtons } from '../../../../shared/ui/FilterButtons';
import { Notice } from '../../../../shared/ui/Notice';
import { PREVIEW_PATH } from '../../../preview/open-preview';
import type { LoadPictures } from '../../../preview/preview-pictures';
import { type Covered, coveredByCard, screenOf, toRect } from '../logic/geometry';
import { placeOn } from '../logic/scene-ops';
import type { HandleActions } from './FriendHandle';
import { HandleLayer } from './HandleLayer';
import { useScale } from './use-scale';
import { type Moment, useSceneFrame } from './use-scene-frame';

const SIZES = {
  wide: { width: 1366, height: 768 },
  tablet: { width: 820, height: 1180 },
  phone: { width: 390, height: 844 },
} as const;
export type ScreenSize = keyof typeof SIZES;

/** The kids app celebrates this long, plus a moment to look at it. */
const CELEBRATION_MS = 4_500;

type SceneFrameProps = HandleActions & {
  kidsOrigin: string;
  scene: SceneDraft;
  size: ScreenSize;
  onSize: (size: ScreenSize) => void;
  selectedId: string | undefined;
  nameOf: (friend: SceneFriend) => string;
  loadPictures: LoadPictures;
};

/** The real kids app with a sample question, shown smaller so that it fits, and handles over it. */
export function SceneFrame({
  kidsOrigin,
  scene,
  size,
  onSize,
  selectedId,
  nameOf,
  loadPictures,
  ...actions
}: SceneFrameProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const frame = useRef<HTMLIFrameElement>(null);
  const [moment, setMoment] = useState<Moment>('thinking');
  const [isCelebrating, setIsCelebrating] = useState(false);
  const { isReady, hasFailed, layout, play, tryAgain, attempt } = useSceneFrame({
    kidsOrigin,
    frameRef: frame,
    scene,
    language,
    loadPictures,
  });
  const { width, height } = SIZES[size];
  const [room, scale] = useScale(width, height);
  const celebration = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(celebration.current), []);

  function show(next: Moment) {
    setMoment(next);
    play(next);
    clearTimeout(celebration.current);
    setIsCelebrating(next === 'right');
    if (next === 'right')
      celebration.current = setTimeout(() => setIsCelebrating(false), CELEBRATION_MS);
  }

  const covered = layout ? coveredFriends(scene, layout) : [];

  return (
    <section aria-label={t('scenes.title')} className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterButtons
          label={t('scenes.canvas.screen')}
          value={size}
          onChange={onSize}
          options={[
            { value: 'wide', label: t('scenes.screens.wide') },
            { value: 'tablet', label: t('scenes.screens.tablet') },
            { value: 'phone', label: t('scenes.screens.phone') },
          ]}
        />
        <FilterButtons
          label={t('scenes.canvas.moment')}
          value={moment}
          onChange={show}
          options={[
            { value: 'thinking', label: t('scenes.moments.thinking') },
            { value: 'right', label: t('scenes.moments.right') },
            { value: 'wrong', label: t('scenes.moments.wrong') },
          ]}
        />
      </div>
      {hasFailed ? (
        <Notice tone="error">
          <p>{t('editor.preview.failed')}</p>
          <Button size="compact" variant="secondary" onClick={tryAgain}>
            {t('scenes.canvas.tryAgain')}
          </Button>
        </Notice>
      ) : null}
      <div ref={room} className="w-full">
        <div
          className="relative mx-auto rounded-xl bg-surface-muted"
          style={{ width: width * scale, height: height * scale }}
        >
          <iframe
            key={attempt}
            ref={frame}
            title={t('editor.preview.title')}
            src={`${kidsOrigin}${PREVIEW_PATH}`}
            sandbox="allow-scripts allow-same-origin"
            referrerPolicy="no-referrer"
            tabIndex={-1}
            className="pointer-events-none absolute top-0 left-0 origin-top-left rounded-3xl bg-card"
            style={{ width, height, transform: `scale(${scale})` }}
          />
          {isReady && layout && !isCelebrating ? (
            <HandleLayer
              scene={scene}
              layout={layout}
              scale={scale}
              selectedId={selectedId}
              nameOf={nameOf}
              {...actions}
            />
          ) : null}
        </div>
      </div>
      {moment === 'right' && hasReducedMotion() ? <p>{t('scenes.canvas.motionOff')}</p> : null}
      {covered.map(({ friend, how }) => (
        <Notice key={friend.id} tone="warning">
          {how === 'partly'
            ? `${nameOf(friend)}: ${t('scenes.partlyBehindCard')}`
            : t('scenes.checks.hidden', {
                name: nameOf(friend),
                screen: t(`scenes.screens.${size}`),
              })}
        </Notice>
      ))}
      <p className="text-ink-soft">{t('scenes.canvas.help')}</p>
    </section>
  );
}

const hasReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function coveredFriends(scene: SceneDraft, layout: Parameters<typeof screenOf>[0]) {
  const screen = screenOf(layout);
  return scene.friends.flatMap((friend) => {
    const place = placeOn(friend, screen);
    const how: Covered = place ? coveredByCard(toRect(place, layout.playArea), layout.card) : 'no';
    return how === 'no' ? [] : [{ friend, how }];
  });
}
