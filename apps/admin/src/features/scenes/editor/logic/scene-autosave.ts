import type { StaffResult } from '../../../session/staff-call';

export const SAVE_DELAY_MS = 1_000;
export const RETRY_DELAYS_MS = [5_000, 15_000, 60_000] as const;

const CONFLICT = 'scenes.changedElsewhere';
/** Everything else is about the scene itself, so sending it again would not help. */
const WORTH_RETRYING = ['errors.offline', 'errors.generic', 'errors.rate_limited'];

export type AutosaveState =
  { status: 'saved' | 'saving' | 'retrying' | 'conflict' } | { status: 'failed'; errorKey: string };

export type SaveDraft<T> = (
  value: T,
  draftUpdatedAt: string,
) => Promise<StaffResult<{ draftUpdatedAt: string }>>;

export type SceneAutosave<T> = ReturnType<typeof createSceneAutosave<T>>;

/** Saves the newest value, one call at a time. Outside React, so that timers and calls stay simple. */
export function createSceneAutosave<T>(
  save: SaveDraft<T>,
  first: { value: T; draftUpdatedAt: string },
  onState: (state: AutosaveState) => void,
) {
  let { draftUpdatedAt } = first;
  let latest = first.value;
  let savedJson = JSON.stringify(first.value);
  let state: AutosaveState = { status: 'saved' };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | undefined;
  let retries = 0;
  let isOpen = true;

  const isSaved = () => JSON.stringify(latest) === savedJson;

  function setState(next: AutosaveState) {
    state = next;
    onState(next);
  }

  function saveIn(delay: number) {
    clearTimeout(timer);
    if (isOpen) timer = setTimeout(() => void saveNow(), delay);
  }

  function saveNow(): Promise<void> {
    clearTimeout(timer);
    running ??= saveOnce().finally(() => {
      running = undefined;
    });
    return running;
  }

  async function saveOnce() {
    const sentJson = JSON.stringify(latest);
    if (retries === 0) setState({ status: 'saving' });
    const result = await save(latest, draftUpdatedAt);
    if (result.ok) {
      ({ draftUpdatedAt } = result.data);
      savedJson = sentJson;
      retries = 0;
      if (isSaved()) return setState({ status: 'saved' });
      setState({ status: 'saving' });
      return saveIn(SAVE_DELAY_MS);
    }
    if (result.errorKey === CONFLICT) return setState({ status: 'conflict' });
    if (WORTH_RETRYING.includes(result.errorKey)) {
      setState({ status: 'retrying' });
      saveIn(RETRY_DELAYS_MS[Math.min(retries, RETRY_DELAYS_MS.length - 1)]!);
      retries += 1;
      return;
    }
    setState({ status: 'failed', errorKey: result.errorKey });
    // Changed while the refused one was on its way: the newer one may be fine.
    if (JSON.stringify(latest) !== sentJson) saveIn(SAVE_DELAY_MS);
  }

  return {
    change(value: T) {
      latest = value;
      if (state.status === 'conflict' || running) return;
      if (isSaved()) {
        clearTimeout(timer);
        retries = 0;
        if (state.status !== 'saved') setState({ status: 'saved' });
        return;
      }
      if (retries === 0) setState({ status: 'saving' });
      saveIn(SAVE_DELAY_MS);
    },
    /** Before publishing. The time of the saved draft, or undefined when it could not be saved. */
    async saveAll(): Promise<string | undefined> {
      await running;
      if (state.status === 'conflict') return undefined;
      if (!isSaved()) await saveNow();
      return isSaved() ? draftUpdatedAt : undefined;
    },
    /** The server has this one now: loaded again, published or restored. */
    accept(value: T, updatedAt: string) {
      clearTimeout(timer);
      latest = value;
      savedJson = JSON.stringify(value);
      draftUpdatedAt = updatedAt;
      retries = 0;
      setState({ status: 'saved' });
    },
    open() {
      isOpen = true;
    },
    close() {
      isOpen = false;
      clearTimeout(timer);
    },
  };
}
