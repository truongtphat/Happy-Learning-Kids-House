import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoad } from '../../packs';
import { getLessonRecord, type LessonRecordRow } from './lesson-record-api';
import { toMinutes } from './summary-format';

const SHOWN_AT_FIRST = 5;

type LessonRecordProps = { childId: string; titles: ReadonlyMap<string, string> };

async function loadRecord(childId: string): Promise<LessonRecordRow[]> {
  const reply = await getLessonRecord(childId);
  if (!reply.ok) throw new Error(reply.errorKey);
  return reply.data;
}

/** What the child practised. No percent, no average, no color for good or bad. */
export function LessonRecord({ childId, titles }: LessonRecordProps) {
  const { t } = useTranslation();
  const [showsAll, setShowsAll] = useState(false);
  const record = useLoad(childId, loadRecord);

  if (record.status === 'loading') return <p>{t('dashboard.loading')}</p>;
  if (record.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-4">
        <p>{t('record.loadError')}</p>
        <Button size="sm" variant="secondary" onClick={record.reload}>
          {t('common.retry')}
        </Button>
      </div>
    );
  }

  // A lesson that is no longer published has no name to show.
  const rows = record.value.filter(({ lessonId }) => titles.has(lessonId));
  if (rows.length === 0) return <p>{t('record.empty')}</p>;

  return (
    <>
      <ul className="flex flex-col divide-y divide-border">
        {rows.slice(0, showsAll ? undefined : SHOWN_AT_FIRST).map((row) => (
          <RecordRow key={row.lessonId} row={row} title={titles.get(row.lessonId)!} />
        ))}
      </ul>
      {rows.length > SHOWN_AT_FIRST ? (
        <Button
          size="sm"
          variant="ghost"
          className="self-start"
          aria-expanded={showsAll}
          onClick={() => setShowsAll(!showsAll)}
        >
          {t(showsAll ? 'record.showLess' : 'record.showAll')}
        </Button>
      ) : null}
    </>
  );
}

function RecordRow({ row, title }: { row: LessonRecordRow; title: string }) {
  const { t } = useTranslation();
  const questions = Number(row.questions);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 py-2">
      <span>{title}</span>
      <span className="text-right">
        {row.seconds === null
          ? t('record.noTime')
          : t('record.minutes', { count: Math.max(1, toMinutes(row.seconds)) })}
      </span>
      <span className="text-base text-ink-soft">
        {questions > 0
          ? t('record.firstTry', { correct: Number(row.firstTryCorrect), total: questions })
          : null}
      </span>
      <span className="text-right text-base text-ink-soft">
        {row.completedAt
          ? t('dashboard.recentStars', { count: Number(row.bestStars) })
          : t('record.notFinished')}
      </span>
    </li>
  );
}
