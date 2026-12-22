import { ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { useAccessGuard } from '../access';
import { useLessonProgress } from '../progress';
import { getActiveChildId } from '../progress/active-child';
import { getEarnedRewards } from './reward-store';
import { REWARD_SLUGS, type RewardSlug, stickerSrc } from './rewards';

export function RewardsScreen() {
  useAccessGuard();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { progress } = useLessonProgress();
  const earned = useEarnedRewards();
  const totalStars = Object.values(progress).reduce((sum, row) => sum + row.bestStars, 0);

  return (
    <ScreenFrame
      topBar={
        <TopBar
          title={t('rewards.title')}
          backLabel={t('nav.back')}
          onBack={() => navigate('/map')}
        />
      }
    >
      <p className="text-center text-xl">{t('rewards.totalStars', { count: totalStars })}</p>
      {earned.length === 0 ? <p className="text-center text-xl">{t('rewards.empty')}</p> : null}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {REWARD_SLUGS.map((slug) => (
          <StickerCard key={slug} slug={slug} earned={earned.includes(slug)} />
        ))}
      </ul>
      <p className="text-center text-lg">{t('rewards.syncNote')}</p>
    </ScreenFrame>
  );
}

function useEarnedRewards(): string[] {
  const [earned, setEarned] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    getActiveChildId()
      .then((childId) => getEarnedRewards(childId))
      .then((rewards) => {
        if (active) setEarned(rewards);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return earned;
}

function StickerCard({ slug, earned }: { slug: RewardSlug; earned: boolean }) {
  const { t } = useTranslation();
  const [pictureMissing, setPictureMissing] = useState(false);

  return (
    <li
      className={`flex flex-col items-center gap-2 rounded-[var(--radius-card)] p-4 ${earned ? '' : 'border-2 border-dashed border-border'}`}
    >
      <div
        className={`flex h-24 w-24 items-center justify-center text-5xl ${earned ? '' : 'opacity-50 grayscale'}`}
      >
        {pictureMissing ? (
          <span aria-hidden="true">⭐</span>
        ) : (
          <img
            src={stickerSrc(slug)}
            alt=""
            className="h-24 w-24 object-contain"
            onError={() => setPictureMissing(true)}
          />
        )}
      </div>
      <p className="font-heading text-xl">{t(`rewards.names.${slug}`)}</p>
      <p className="text-lg">{earned ? t('rewards.earned') : t('rewards.locked')}</p>
    </li>
  );
}
