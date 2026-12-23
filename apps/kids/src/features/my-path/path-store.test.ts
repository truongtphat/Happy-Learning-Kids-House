import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setActiveChildId } from '../progress/active-child';
import { progressDatabase } from '../progress/db';
import { setSetting } from '../progress/progress-store';
import { getActivePath, PATH_CHANGED_EVENT, savePath } from './path-store';

const PATH = { title: 'Weekend', lessonIds: ['lang-letters-01', 'math-count-01'] };

beforeEach(async () => {
  await progressDatabase.settings.clear();
  await setActiveChildId('child-1');
});

describe('path store', () => {
  it('keeps one path per child', async () => {
    await savePath('child-1', PATH);
    expect(await getActivePath()).toEqual(PATH);
    await setActiveChildId('child-2');
    expect(await getActivePath()).toBeUndefined();
  });

  it('removes the path when the adult takes it away', async () => {
    await savePath('child-1', PATH);
    await savePath('child-1', null);
    expect(await getActivePath()).toBeUndefined();
  });

  it('tells open screens only about a real change', async () => {
    const changed = vi.fn();
    window.addEventListener(PATH_CHANGED_EVENT, changed);
    await savePath('child-1', null);
    expect(changed).not.toHaveBeenCalled();
    await savePath('child-1', PATH);
    await savePath('child-1', { ...PATH });
    expect(changed).toHaveBeenCalledTimes(1);
    window.removeEventListener(PATH_CHANGED_EVENT, changed);
  });

  it.each(['broken', '{}', '{"title":"a","lessonIds":[1]}'])(
    'reads the damaged entry %s as no path',
    async (value) => {
      await setSetting('path:child-1', value);
      expect(await getActivePath()).toBeUndefined();
    },
  );
});
