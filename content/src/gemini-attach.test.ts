import { describe, expect, it } from 'vitest';

import { attachEndpoint, OPEN_CHROME_ENDPOINT } from './gemini-attach';

describe('attachEndpoint', () => {
  it('returns null without the flag', () => {
    expect(attachEndpoint(['cat', '--force'])).toBeNull();
  });

  it('uses the Chrome that is already open by default', () => {
    expect(attachEndpoint(['cat', '--attach'])).toBe(OPEN_CHROME_ENDPOINT);
    expect(attachEndpoint(['--attach='])).toBe(OPEN_CHROME_ENDPOINT);
  });

  it('keeps an explicit address whole', () => {
    expect(attachEndpoint(['--attach=http://localhost:9222/?a=b'])).toBe(
      'http://localhost:9222/?a=b',
    );
  });
});
