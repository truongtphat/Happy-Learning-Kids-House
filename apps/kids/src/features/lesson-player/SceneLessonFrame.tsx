import { useRef } from 'react';

import { NunuPicture } from '../../shared/ui/NunuPicture';
import {
  type LessonScene,
  SceneBackdrop,
  SceneCheer,
  SceneFriends,
  useSceneLayout,
} from '../scene';
import type { LessonFrameProps } from './LessonFrame';

type SceneLessonFrameProps = LessonFrameProps & { lessonScene: LessonScene };

/** The lesson on one plain card in front of its scene; Nunu stands on the ground beside or below it. */
export function SceneLessonFrame({
  banner,
  topBar,
  nunu,
  question,
  activityId,
  children,
  bottomBar,
  lessonScene: { scene, pictureUrl },
  celebrating = false,
}: SceneLessonFrameProps) {
  const playArea = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  useSceneLayout({ playArea, card }, activityId);

  return (
    <main className="flex h-[calc(var(--visible-height,100dvh)-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col bg-paper">
      {banner}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {scene?.background ? (
          <SceneBackdrop key={scene.background} src={pictureUrl(scene.background)} />
        ) : null}
        <div
          data-lesson-top
          className="relative flex items-center gap-2 px-3 pb-2 pt-4 md:gap-4 md:px-5 short:pb-1.5 short:pt-2"
        >
          {topBar}
        </div>
        <div ref={playArea} data-play-area className="scene-play-area relative min-h-0 flex-1">
          {scene && celebrating ? (
            <SceneCheer
              cheer={scene.cheer}
              pictureUrl={pictureUrl}
              movingFriends={scene.friends.filter(({ move }) => move !== 'none').length}
            />
          ) : null}
          {scene ? (
            <SceneFriends
              friends={scene.friends}
              pictureUrl={pictureUrl}
              celebrating={celebrating}
            />
          ) : null}
          <div data-nunu className="scene-nunu">
            <span
              aria-hidden="true"
              className="absolute inset-x-[14%] bottom-[-0.5%] h-[6%] rounded-[50%] bg-ink/16"
            />
            <div
              className={`relative size-full origin-bottom motion-reduce:animate-none ${celebrating ? 'animate-scene-jump' : ''}`}
            >
              <NunuPicture
                pose={nunu.pose}
                label={nunu.label}
                outfit={scene?.outfit}
                className="mx-auto h-full w-auto max-w-full object-bottom"
              />
            </div>
          </div>
          <section
            ref={card}
            data-lesson-card
            className="scene-card grid grid-rows-[auto_minmax(0,1fr)]"
          >
            <div
              data-card-face
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-(--card-height,100%) rounded-[30px] bg-card shadow-[0_6px_20px_rgb(47_52_55/0.14)]"
            />
            <div className="relative flex items-center gap-3 px-4 pt-3 md:px-7 md:pt-5 short:px-4 short:pt-2.5 lg:short:px-7 sideways-phone:pt-1.5">
              <div className="flex-1">{question.text}</div>
              {question.action}
            </div>
            <div
              data-activity-area
              className="relative min-h-0 overflow-y-auto [container-type:size]"
            >
              <div className="px-3 pb-3.5 pt-3 md:px-7 md:pb-7 short:px-3 short:pb-3 short:pt-2 lg:short:px-7 sideways-phone:pb-1.5 sideways-phone:pt-1">
                {children}
              </div>
            </div>
          </section>
        </div>
      </div>
      {bottomBar}
    </main>
  );
}
