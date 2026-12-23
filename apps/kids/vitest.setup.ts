import '@testing-library/jest-dom/vitest';

import { configure } from '@testing-library/react';
import { beforeEach } from 'vitest';

import i18n from './src/shared/i18n/i18n';

// Lazy routes load slowly when several suites share the machine (the push hook runs two at once).
configure({ asyncUtilTimeout: 5000 });

// jsdom has no scrolling.
Element.prototype.scrollTo = () => undefined;
Element.prototype.scrollIntoView = () => undefined;

// jsdom has no layout, so nothing ever changes its size.
globalThis.ResizeObserver = class {
  observe = () => undefined;
  unobserve = () => undefined;
  disconnect = () => undefined;
};

// i18n is a singleton: reset it with storage so tests don't leak language state.
beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('en');
});
