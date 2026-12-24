import { otherLanguage } from '@dreamylearn/language';
import { changeLanguage, useLanguage } from '@dreamylearn/language/i18n';
import { Button, Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { WORLD_MAP_ART } from '../../shared/ui/art';
import { ArtImage } from '../../shared/ui/ArtImage';
import { NunuPicture } from '../../shared/ui/NunuPicture';
import { useAfterFirstPaint } from '../../shared/ui/use-after-first-paint';

export function WelcomeScreen() {
  const { t } = useTranslation();
  const nextLanguage = otherLanguage(useLanguage());
  const navigate = useNavigate();
  const showArt = useAfterFirstPaint();

  return (
    <main className="relative isolate flex min-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col items-center overflow-hidden">
      {showArt ? (
        <ArtImage
          art={WORLD_MAP_ART}
          alt=""
          sizes="100vw"
          priority
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
      ) : null}
      <div className="flex w-full flex-wrap justify-end gap-3 p-4 max-sm:[&>button]:px-4 short:pb-0">
        <Button
          variant="secondary"
          icon={<Icon name="adult" />}
          onClick={() => navigate('/parent')}
        >
          {t('welcome.parentArea')}
        </Button>
        <Button
          variant="secondary"
          lang={nextLanguage}
          onClick={() => changeLanguage(nextLanguage)}
        >
          {t('welcome.switchLanguage')}
        </Button>
      </div>
      <div className="mt-auto flex w-full max-w-[860px] flex-col items-center sm:flex-row sm:items-end sm:px-6">
        {/* The space is kept from the start, so nothing moves when Nunu arrives. */}
        <div className="z-10 -mb-6 flex h-[clamp(11rem,40dvh,20rem)] shrink-0 justify-center sm:-mr-7 sm:mb-2 sm:h-[clamp(16rem,48vw,30rem)] sm:w-[clamp(11rem,33vw,20.5rem)] sm:items-end short:sm:h-[min(48vw,60dvh)]">
          {showArt ? <NunuPicture pose="wave" label="" className="h-full max-w-full" /> : null}
        </div>
        <div className="flex w-full flex-1 flex-col items-center gap-3 rounded-t-[36px] bg-card px-6 pb-8 pt-9 text-center shadow-soft sm:mb-12 sm:items-start sm:rounded-[36px] sm:pl-14 sm:pr-10 sm:text-left short:gap-2 short:pb-6 short:pt-6 short:sm:mb-4">
          <h1 className="font-heading text-4xl leading-tight md:text-5xl short:text-4xl">
            {t('welcome.title')}
          </h1>
          <p className="text-xl text-ink-soft md:text-2xl">{t('welcome.subtitle')}</p>
          <Button
            size="lg"
            icon={<Icon name="play" />}
            className="mt-3 w-full sm:w-auto sm:px-12"
            onClick={() => navigate('/map')}
          >
            {t('welcome.start')}
          </Button>
        </div>
      </div>
    </main>
  );
}
