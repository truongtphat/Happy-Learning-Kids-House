import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { headersFor, withApiAddress, withPreviewRule } from './kids-headers';

const HEADERS = readFileSync('public/_headers', 'utf8');
const STUDIO = 'https://studio.example.test';

describe('withApiAddress', () => {
  it('allows the API on every page, the preview included', () => {
    const file = withPreviewRule(withApiAddress(HEADERS, 'https://api.example.test/v1'), STUDIO);
    for (const page of ['/', '/preview']) {
      expect(headersFor(file, page)['Content-Security-Policy']).toContain(
        "connect-src 'self' https://api.example.test;",
      );
    }
  });

  it('allows only the app itself when no address is set', () => {
    expect(withApiAddress(HEADERS, undefined)).toBe(HEADERS);
  });
});

describe('withPreviewRule', () => {
  it('lets exactly the Studio embed /preview, and nobody embed the rest', () => {
    const [general, preview] = withPreviewRule(HEADERS, STUDIO).split('\n/preview\n');
    expect(general).toMatch(/^\/\*\r?\n/);
    expect(general).toContain("frame-ancestors 'none'");
    expect(preview).toMatch(/^ {2}! Content-Security-Policy\n/);
    expect(preview).toMatch(new RegExp(`frame-ancestors ${STUDIO}\\s*$`));
  });

  it('keeps the rest of the policy for /preview', () => {
    const policies = withPreviewRule(HEADERS, STUDIO).match(/Content-Security-Policy: .+/g) ?? [];
    const [general, preview] = policies.map((policy) => policy.trim().split('; ').slice(0, -1));
    expect(preview).toEqual(general);
  });

  it('allows nobody when no Studio address is set', () => {
    expect(withPreviewRule(HEADERS, undefined)).toBe(HEADERS);
    expect(withPreviewRule(HEADERS, '')).toBe(HEADERS);
  });

  it('refuses anything that is not a plain origin', () => {
    expect(() => withPreviewRule(HEADERS, `${STUDIO}/path`)).toThrow();
    expect(() => withPreviewRule(HEADERS, `${STUDIO} https://evil.example`)).toThrow();
  });
});

describe('headersFor', () => {
  it('gives /preview one policy that names the Studio, and the general one elsewhere', () => {
    const file = withPreviewRule(HEADERS, STUDIO);
    const preview = headersFor(file, '/preview');
    expect(preview['Content-Security-Policy']).toContain(`frame-ancestors ${STUDIO}`);
    expect(preview['Content-Security-Policy']).not.toContain("frame-ancestors 'none'");
    expect(preview['X-Content-Type-Options']).toBe('nosniff');

    for (const page of ['/', '/map', '/preview/more']) {
      expect(headersFor(file, page)['Content-Security-Policy']).toContain("frame-ancestors 'none'");
    }
  });
});
