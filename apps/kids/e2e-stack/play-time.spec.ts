import { expect, test } from '@playwright/test';

import { linkDevice, openPass, playMinutes, setTimeLimit, syncOnReturn } from './child-device';
import { signUpWithChild } from './sign-up';

test('play time of two devices is added up, also from a day offline', async ({
  page: parent,
  browser,
  baseURL,
}) => {
  const password = await signUpWithChild(parent);
  await openPass(parent, password);
  const tablet = await linkDevice(parent, browser, baseURL);
  await parent.getByRole('button', { name: 'Done' }).click();
  const phone = await linkDevice(parent, browser, baseURL);
  await setTimeLimit(parent, '30');

  await tablet.context().setOffline(true);
  await playMinutes(tablet, 12, 1);
  await playMinutes(tablet, 20);
  await tablet.context().setOffline(false);
  await syncOnReturn(tablet);
  await tablet.goto('/map');
  await expect(tablet.getByRole('heading', { name: 'Your world' })).toBeVisible();

  await parent.getByRole('tab', { name: 'Progress' }).click();
  await expect(parent.getByText('32 min · 2 days')).toBeVisible();

  // Neither device alone reaches the 30 minutes.
  await playMinutes(phone, 15);
  await syncOnReturn(phone);
  await phone.goto('/map');
  await expect(phone.getByRole('heading', { name: 'See you tomorrow!' })).toBeVisible();
  await syncOnReturn(tablet);
  await tablet.goto('/map');
  await expect(tablet.getByRole('heading', { name: 'See you tomorrow!' })).toBeVisible();

  await parent.getByRole('tab', { name: 'Children' }).click();
  await parent.getByRole('tab', { name: 'Progress' }).click();
  await expect(parent.getByText('47 min · 2 days')).toBeVisible();
  await tablet.context().close();
  await phone.context().close();
});
