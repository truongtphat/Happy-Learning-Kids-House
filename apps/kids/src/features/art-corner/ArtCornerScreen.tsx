import type { ArtCorner } from '@dreamylearn/lesson-schema';
import { ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { useAccessGuard } from '../access';
import { loadArtCorner, prefetchPictures, useLoad } from '../packs';
import { getActiveChildId } from '../progress/active-child';
import { useTimeUpRedirect } from '../time-limit';
import { ArtMessage } from './desk/ArtMessage';
import { drawingAddress, newDrawingAddress } from './desk/draw-address';
import type { Drawing } from './drawings/drawing-types';
import { listDrawings, MAX_DRAWINGS, throwAway } from './drawings/drawings-store';
import { MyDrawings } from './MyDrawings';
import { PictureGrid } from './PictureGrid';
import { SessionEndCard } from './SessionEndCard';
import { useArtTime } from './use-art-time';
import { useSessionEnd } from './use-session-end';

type Gallery = { corner: ArtCorner; drawings: Drawing[] };

async function loadGallery(): Promise<Gallery> {
  const [corner, drawings] = await Promise.all([
    loadArtCorner(),
    // Without storage the child can still draw; the desk then says that nothing is kept.
    getActiveChildId()
      .then(listDrawings)
      .catch(() => []),
  ]);
  return { corner, drawings };
}

const nothingToSettle = async (): Promise<void> => undefined;

export function ArtCornerScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const access = useAccessGuard();
  useTimeUpRedirect();
  useArtTime();
  const sessionEnd = useSessionEnd(nothingToSettle);
  const gallery = useLoad(access === 'open' ? 'gallery' : null, loadGallery);
  const goBack = () => navigate('/map');

  if (gallery.status === 'loading') {
    return <ArtMessage text={t('draw.loading')} onBack={goBack} />;
  }
  if (gallery.status === 'error') {
    return <ArtMessage text={t('draw.loadError')} onBack={goBack} onRetry={gallery.reload} />;
  }
  return (
    <>
      <GalleryView {...gallery.value} onBack={goBack} />
      {sessionEnd ? <SessionEndCard end={sessionEnd} /> : null}
    </>
  );
}

function GalleryView({ corner, drawings: stored, onBack }: Gallery & { onBack: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [drawings, setDrawings] = useState(stored);
  const [isFullShown, setIsFullShown] = useState(false);
  const mine = useRef<HTMLElement>(null);
  const isFull = drawings.length >= MAX_DRAWINGS;

  useEffect(() => {
    void prefetchPictures(corner.pictures);
  }, [corner]);

  const startNew = (pictureId: string): void => {
    if (!isFull) {
      navigate(newDrawingAddress(pictureId));
      return;
    }
    setIsFullShown(true);
    mine.current?.scrollIntoView?.();
  };

  const remove = useCallback(async (id: string) => {
    await throwAway(id);
    setDrawings((current) => current.filter((drawing) => drawing.id !== id));
  }, []);

  return (
    <ScreenFrame
      topBar={<TopBar title={t('draw.title')} backLabel={t('nav.back')} onBack={onBack} />}
    >
      <PictureGrid pictures={corner.pictures} onStart={startNew} />
      <section ref={mine} aria-labelledby="my-drawings" className="flex scroll-mt-4 flex-col gap-4">
        <h2 id="my-drawings" className="font-heading text-3xl font-semibold">
          {t('draw.mine')}
        </h2>
        <p role="status" className={isFull && isFullShown ? 'text-xl font-bold' : 'sr-only'}>
          {isFull && isFullShown ? t('draw.full') : ''}
        </p>
        <MyDrawings
          drawings={drawings}
          onOpen={(id) => navigate(drawingAddress(id))}
          onThrowAway={remove}
        />
      </section>
    </ScreenFrame>
  );
}
