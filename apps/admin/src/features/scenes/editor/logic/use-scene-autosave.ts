import { useEffect, useState } from 'react';

import { type AutosaveState, createSceneAutosave, type SaveDraft } from './scene-autosave';

/** Saves 1 s after the last change. `first` and `save` count only at the start. */
export function useSceneAutosave<T>(
  value: T,
  first: { value: T; draftUpdatedAt: string },
  save: SaveDraft<T>,
) {
  const [state, setState] = useState<AutosaveState>({ status: 'saved' });
  const [autosave] = useState(() => createSceneAutosave(save, first, setState));

  useEffect(() => {
    autosave.open();
    return () => autosave.close();
  }, [autosave]);

  useEffect(() => autosave.change(value), [autosave, value]);

  return { state, saveAll: autosave.saveAll, accept: autosave.accept };
}
