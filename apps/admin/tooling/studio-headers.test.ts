import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { withAddresses } from './studio-headers';

const HEADERS = readFileSync('public/_headers', 'utf8');

describe('withAddresses', () => {
  it('allows exactly the API and the kids app', () => {
    const headers = withAddresses(HEADERS, {
      apiUrl: 'https://api.example.test/v1',
      kidsOrigin: 'https://kids.example.test',
    });
    expect(headers).toContain("connect-src 'self' https://api.example.test;");
    expect(headers).toContain('frame-src https://kids.example.test;');
  });

  it('stays closed when no address is set', () => {
    expect(withAddresses(HEADERS, {})).toBe(HEADERS);
    expect(HEADERS).toContain("frame-src 'none'");
  });

  it('cannot be embedded and runs only its own scripts', () => {
    expect(HEADERS).toContain("frame-ancestors 'none'");
    expect(HEADERS).toContain("script-src 'self';");
  });
});
