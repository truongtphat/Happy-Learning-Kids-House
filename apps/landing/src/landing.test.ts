import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const sourceDirectory = path.dirname(fileURLToPath(import.meta.url));
const readSource = (relativePath: string) =>
  readFileSync(path.join(sourceDirectory, relativePath), 'utf8');

const englishPage = readSource('index.html');
const vietnamesePage = readSource('vi/index.html');
const stylesheet = readSource('styles.css');
const pages = [englishPage, vietnamesePage];

describe('parent landing page', () => {
  it('pagesHaveNoScriptOrExternalUrl', () => {
    for (const source of [...pages, stylesheet]) {
      expect(source).not.toMatch(/<script/i);
      expect(source).not.toMatch(/<iframe/i);
      expect(source).not.toMatch(/<form/i);
      expect(source).not.toMatch(/https?:\/\//i);
    }
  });

  it('pagesDeclareTheirLanguage', () => {
    expect(englishPage).toContain('lang="en"');
    expect(vietnamesePage).toContain('lang="vi"');
  });

  it('pagesLinkToEachOther', () => {
    expect(englishPage).toMatch(/<a[^>]*hreflang="vi"/);
    expect(vietnamesePage).toMatch(/<a[^>]*hreflang="en"/);
  });

  it('pagesLinkToThePrivacyNotice', () => {
    for (const source of pages) {
      expect(source).toMatch(/href="(\.\.\/)?privacy\/"/);
    }
  });

  it('imagesHaveAltText', () => {
    for (const source of pages) {
      const images = source.match(/<img\b[^>]*>/gi) ?? [];
      expect(images.length).toBeGreaterThan(0);
      for (const image of images) {
        expect(image).toMatch(/\balt="[^"]+"/);
      }
    }
  });
});
