import '@testing-library/jest-dom/vitest';

import { beforeEach } from 'vitest';

import i18n from './src/shared/i18n/i18n';

// jsdom has no modal dialogs: open and close them, and move the focus in as a browser does.
HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.open = true;
  this.querySelector<HTMLElement>('button, input, select, textarea')?.focus();
};
HTMLDialogElement.prototype.close ??= function close() {
  this.open = false;
};

// i18n is a singleton: reset it with storage so tests don't leak language state.
beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('en');
});
