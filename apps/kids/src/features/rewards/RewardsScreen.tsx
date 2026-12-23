import { Icon, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { useAccessGuard } from '../access';
import { type LessonProgress, useLessonProgress } from '../progress';
import { getActiveChildId } from '../progress/active-child';
import { earnedRewards, lessonsToGo } from './reward-rules';
import { getEarnedRewards } from './reward-store';
import { REWARD_SLUGS, type RewardSlug } from './rewards';
import { StickerPicture } from './StickerPicture';

export function RewardsScreen() {
  useAccessGuard();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { progress, ready } = useLessonProgress();
  const fromServer = useServerRewards();
  const lessons = Object.values(progress);
  const earned = earnedRewards(lessons, fromServer ?? []);
  const totalStars = lessons.reduce((sum, { bestStars }) => sum + bestStars, 0);

  return (
    <ScreenFrame
      topBar={
        <TopBar
          title={t('rewards.title')}
          backLabel={t('nav.back')}
          onBack={() => navigate('/map')}
          end={
            <p className="flex items-center gap-1.5 font-heading text-[1.75rem] font-semibold">
              <Icon name="star" size={34} className="text-reward" />
              <span aria-hidden="true">{totalStars}</span>
              <span className="sr-only">{t('rewards.totalStars', { count: totalStars })}</span>
            </p>
          }
        />
      }
    >
      {ready && fromServer ? (
        <>
          {earned.length === 0 ? <p className="text-center text-xl">{t('rewards.empty')}</p> : null}
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
            {REWARD_SLUGS.map((slug) => (
              <StickerCard
                key={slug}
                slug={slug}
                earned={earned.includes(slug)}
                lessons={lessons}
              />
            ))}
          </ul>
        </>
      ) : null}
    </ScreenFrame>
  );
}

/** Undefined while loading, so an earned sticker is never shown as missing for a moment. */
function useServerRewards(): string[] | undefined {
  const [rewards, setRewards] = useState<string[]>();

  useEffect(() => {
    let active = true;
    getActiveChildId()
      .then((childId) => getEarnedRewards(childId))
      .catch(() => [])
      .then((stored) => {
        if (active) setRewards(stored);
      });
    return () => {
      active = false;
    };
  }, []);

  return rewards;
}

type StickerCardProps = { slug: RewardSlug; earned: boolean; lessons: LessonProgress[] };

function StickerCard({ slug, earned, lessons }: StickerCardProps) {
  const { t } = useTranslation();
  const toGo = lessonsToGo(slug, lessons);
  const wish = toGo === undefined ? t('rewards.toGoStars') : t('rewards.toGo', { count: toGo });

  return (
    <li
      className={`flex flex-col items-center gap-1.5 rounded-[32px] border-2 px-3 pb-5 pt-6 text-center ${
        earned ? 'border-border bg-card' : 'border-dashed border-border'
      }`}
    >
      <StickerPicture
        slug={slug}
        earned={earned}
        className="mb-3 h-[clamp(8rem,24dvh,14.5rem)] max-w-full"
      />
      <p className="font-heading text-2xl font-semibold leading-tight">
        {t(`rewards.names.${slug}`)}
      </p>
      <p className="text-xl leading-snug text-ink-soft">{earned ? t('rewards.earned') : wish}</p>
    </li>
  );
}
