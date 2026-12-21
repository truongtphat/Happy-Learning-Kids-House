import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { downloadJson } from './download-json';

describe('downloadJson', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:export');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('clicksADownloadLinkAndRevokes', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadJson('dreamylearn-export.json', { lessons: 1 });

    expect(click).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:export');
    expect(document.querySelector('a[download="dreamylearn-export.json"]')).toBeNull();
  });
});
