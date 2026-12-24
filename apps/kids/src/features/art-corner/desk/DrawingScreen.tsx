import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';

import { useAccessGuard } from '../../access';
import { setBreakGate } from '../../eye-health';
import { useLoad } from '../../packs';
import { useTimeUpRedirect } from '../../time-limit';
import { useDrawing } from '../drawings/use-drawing';
import { SessionEndCard } from '../SessionEndCard';
import { useArtTime } from '../use-art-time';
import { useSessionEnd } from '../use-session-end';
import { ArtMessage } from './ArtMessage';
import { type CrayonChoice, crayonOf, rememberChoice, startChoice } from './crayon-choice';
import { CrayonBox } from './CrayonBox';
import { ART_CORNER_ADDRESS } from './draw-address';
import { type OpenDesk, openDesk } from './open-desk';
import { Paper } from './Paper';
import { ToolRail } from './ToolRail';

export function DrawingScreen() {
  const { drawingId = '', pictureId } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const access = useAccessGuard();
  useTimeUpRedirect();
  useArtTime();
  const open = useCallback((id: string) => openDesk(id, pictureId), [pictureId]);
  const desk = useLoad(access === 'open' ? drawingId : null, open);
  const goBack = () => navigate(ART_CORNER_ADDRESS, { replace: true });

  if (desk.status === 'loading') return <ArtMessage text={t('draw.loading')} onBack={goBack} />;
  if (desk.status === 'error') {
    return <ArtMessage text={t('draw.loadError')} onBack={goBack} onRetry={desk.reload} />;
  }
  return <Desk key={drawingId} {...desk.value} onBack={goBack} />;
}

function Desk({ corner, drawing, onBack }: OpenDesk & { onBack: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const paper = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useRef<HTMLImageElement>(null);
  const [choice, setChoice] = useState(() => startChoice(corner));
  const [isNotSaved, setIsNotSaved] = useState(false);
  const warn = useCallback(() => setIsNotSaved(true), []);
  const { engine, hasFailed, tools, save } = useDrawing({ paper, canvas, lines }, drawing, warn);
  const crayon = crayonOf(choice, corner.sizes);
  const { color, size, erasing } = crayon;

  useEffect(() => engine?.setCrayon({ color, size, erasing }), [engine, color, size, erasing]);

  /** Never takes the paper away from under a drawing finger. */
  const settle = useCallback(async () => {
    await engine?.whenIdle();
    await save();
  }, [engine, save]);
  const sessionEnd = useSessionEnd(settle);
  useEffect(() => {
    setBreakGate(settle);
    return () => setBreakGate(undefined);
  }, [settle]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const key = event.key.toLowerCase();
      if (!(event.ctrlKey || event.metaKey) || (key !== 'z' && key !== 'y')) return;
      event.preventDefault();
      if (key === 'y' || event.shiftKey) engine?.redo();
      else engine?.undo();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [engine]);

  if (hasFailed) return <ArtMessage text={t('draw.loadError')} onBack={onBack} />;

  const choose = (change: Partial<CrayonChoice>): void => {
    const next = { ...choice, ...change };
    rememberChoice(next);
    setChoice(next);
  };
  const name = drawing.name ? localize(drawing.name, language) : t('draw.blank');

  return (
    <main className="relative grid h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] touch-manipulation gap-3 bg-desk p-3 select-none [-webkit-touch-callout:none] wide:grid-cols-[auto_minmax(0,1fr)_auto] wide:grid-rows-1 flat:grid-cols-[auto_minmax(0,1fr)_auto] flat:grid-rows-1 flat:p-2 upright:grid-cols-1 upright:grid-rows-[minmax(0,1fr)_auto_auto] upright:gap-2 upright:p-1.5">
      <h1 className="sr-only">{name}</h1>
      <ToolRail
        tools={tools}
        sizes={corner.sizes}
        choice={choice}
        onChoose={choose}
        onUndo={() => engine?.undo()}
        onRedo={() => engine?.redo()}
        onZoom={(factor) => engine?.zoomBy(factor)}
        onBack={() => void save().finally(onBack)}
      />
      <Paper
        paperRef={paper}
        canvasRef={canvas}
        linesRef={lines}
        label={t('draw.paper', { name })}
        lines={drawing.lines}
        isReady={engine !== null}
        crayonSize={size}
        zoom={tools.zoom}
      />
      <CrayonBox boxes={corner.boxes} choice={choice} onChoose={choose} />
      {/* Always there, so a screen reader announces the message when it appears. */}
      <div
        role="status"
        className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-4"
      >
        {isNotSaved ? (
          <p className="rounded-[22px] bg-card px-5 py-3 text-center text-xl shadow-soft">
            {t('draw.notSaved')}
          </p>
        ) : null}
      </div>
      {sessionEnd ? <SessionEndCard end={sessionEnd} /> : null}
    </main>
  );
}
