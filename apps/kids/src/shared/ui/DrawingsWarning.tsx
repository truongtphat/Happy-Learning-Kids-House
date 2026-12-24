import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

type DrawingsWarningProps = {
  /** Must be stable: a module function or `useCallback`. */
  count: () => Promise<number>;
  textKey?: 'signOut.drawings' | 'open.drawings';
};

/** Drawings are only on this device. An adult never deletes them without knowing. */
export function DrawingsWarning({ count, textKey = 'signOut.drawings' }: DrawingsWarningProps) {
  const { t } = useTranslation();
  const [drawings, setDrawings] = useState(0);

  useEffect(() => {
    let isOpen = true;
    void count().then((found) => {
      if (isOpen) setDrawings(found);
    });
    return () => {
      isOpen = false;
    };
  }, [count]);

  return drawings > 0 ? <p role="status">{t(textKey, { count: drawings })}</p> : null;
}
