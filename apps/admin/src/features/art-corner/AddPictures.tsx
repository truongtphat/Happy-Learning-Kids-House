import { Button } from '@dreamylearn/ui';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FileDrop } from '../../shared/ui/FileDrop';
import { Notice } from '../../shared/ui/Notice';
import { Panel } from '../../shared/ui/Panel';
import { uploadMedia } from '../media/media-api';
import { suggestedName } from '../media/media-name';
import { addPicture } from './art-corner-api';
import { DEFAULT_LINE_LIMIT } from './clean-lines';
import { encodeLines, PICTURE_TYPES, readScan, toLines } from './line-picture';
import { type Scan, ScanCard } from './ScanCard';

const MAX_NAME_LENGTH = 40;

export function AddPictures({ onAdded }: { onAdded: () => void }) {
  const { t } = useTranslation();
  const [scans, setScans] = useState<Scan[]>([]);
  const [refused, setRefused] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const nextId = useRef(0);

  // One after the other: a photo of 12 MB takes a lot of memory.
  async function readFiles(files: File[]) {
    setRefused([]);
    for (const file of files) {
      const picture = await readScan(file);
      if (!picture) {
        setRefused((names) => [...names, file.name]);
        continue;
      }
      const id = (nextId.current += 1);
      const name = suggestedName(file.name).slice(0, MAX_NAME_LENGTH);
      setScans((current) => [...current, { id, name, picture, limit: DEFAULT_LINE_LIMIT }]);
    }
  }

  function change(id: number, patch: Partial<Scan>) {
    setScans((current) => current.map((scan) => (scan.id === id ? { ...scan, ...patch } : scan)));
  }

  function remove(id: number) {
    setScans((current) => current.filter((scan) => scan.id !== id));
  }

  async function add(scan: Scan): Promise<string | undefined> {
    const lines = await encodeLines(toLines(scan.picture, scan.limit));
    if (!lines) return 'artCorner.errors.tooMuchDetail';
    const file = new File([lines], 'coloring', { type: lines.type });
    const media = await uploadMedia({ file, kind: 'image', name: scan.name });
    if (!media.ok) return media.errorKey;
    const added = await addPicture(media.data.id, { en: scan.name, vi: '' });
    return added.ok ? undefined : added.errorKey;
  }

  async function addAll() {
    setBusy(true);
    for (const scan of scans) {
      const errorKey = await add(scan).catch(() => 'errors.generic');
      if (errorKey) change(scan.id, { errorKey });
      else remove(scan.id);
    }
    setBusy(false);
    onAdded();
  }

  return (
    <Panel title={t('artCorner.add.title')}>
      <div className="flex flex-col gap-4">
        <FileDrop
          title={t('artCorner.add.help')}
          hint={t('artCorner.add.files')}
          chooseLabel={t('artCorner.add.choose')}
          accept={PICTURE_TYPES.join(',')}
          onFiles={(files) => void readFiles(files)}
        />
        {refused.length > 0 ? (
          <Notice tone="error">
            {t('artCorner.errors.wrongFile', { names: refused.join(', ') })}
          </Notice>
        ) : null}
        {scans.length > 0 ? (
          <>
            <ul className="flex flex-col gap-4">
              {scans.map((scan) => (
                <ScanCard
                  key={scan.id}
                  scan={scan}
                  busy={busy}
                  onLimit={(limit) => change(scan.id, { limit, errorKey: undefined })}
                  onRemove={() => remove(scan.id)}
                />
              ))}
            </ul>
            <Button
              size="compact"
              className="self-start"
              disabled={busy}
              onClick={() => void addAll()}
            >
              {t(busy ? 'artCorner.saving' : 'artCorner.add.submit')}
            </Button>
          </>
        ) : null}
      </div>
    </Panel>
  );
}
