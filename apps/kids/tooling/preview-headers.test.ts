import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { withPreviewRule } from './preview-headers';

const HEADERS = readFileSync('public/_headers', 'utf8');
const STUDIO = 'https://studio.example.test';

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
