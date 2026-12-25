import original from '@dreamylearn/content/art-corner.json';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { Panel } from '../../../shared/ui/Panel';
import { type ArtName, getArtCorner } from '../../art-corner/art-corner-api';
import { getMediaFile } from '../../media/media-api';
import { MediaPicture } from '../../media/MediaPicture';
import { openColoringPreview } from '../../preview/open-preview';
import type { Proposal } from '../inbox-api';
import { BothNames } from './BothNames';

type PictureContent = { name: ArtName; theme: string; picture: string };

export function PictureProposal({ proposal }: { proposal: Proposal }) {
  const { t } = useTranslation();
  const { name, theme, picture } = proposal.content as unknown as PictureContent;
  const mediaId = proposal.pictures.find(({ file }) => file === picture)?.mediaId;
  const kidsOrigin = import.meta.env.VITE_KIDS_ORIGIN ?? '';

  function tryOnDesk(id: string) {
    openColoringPreview(kidsOrigin, async () => {
      const [lines, corner] = await Promise.all([getMediaFile(id), getArtCorner()]);
      // Contributors may not read the Studio's crayons; the first ones are good enough to try.
      const { boxes, sizes } = corner.ok
        ? { boxes: corner.data.boxes.filter(({ shown }) => shown), sizes: corner.data.sizes }
        : original;
      return { name, lines: lines.ok ? lines.data : undefined, boxes, sizes };
    });
  }

  return (
    <Panel>
      <div className="flex flex-col gap-3">
        <BothNames name={name} />
        <p className="text-ink-soft">
          {t('artCorner.theme')}: {t(`artCorner.themes.${theme}`, { defaultValue: theme })}
        </p>
        {mediaId ? (
          <>
            <MediaPicture
              mediaId={mediaId}
              name={picture}
              className="aspect-[4/3] w-full max-w-3xl rounded-xl border border-border bg-card"
            />
            {kidsOrigin ? (
              <Button
                size="compact"
                variant="secondary"
                className="self-start"
                onClick={() => tryOnDesk(mediaId)}
              >
                {t('inbox.tryPicture')}
              </Button>
            ) : null}
          </>
        ) : null}
      </div>
    </Panel>
  );
}
