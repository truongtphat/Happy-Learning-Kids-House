import '../../../../shared/i18n/i18n';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderForm } from '../../testing/render-form';

const correctBoxes = () => screen.getAllByRole('checkbox', { name: 'Correct answer' });

describe('MultiChoiceForm', () => {
  it('changes a text and keeps the activity valid', async () => {
    const form = renderForm('multi-choice');
    await userEvent.type(screen.getByLabelText('Choice 1 text (English)'), 's');
    expect(form.current().choices[0]?.label).toMatchObject({ en: 'apples' });
    expect(form.checks()).toEqual([]);
  });

  it('adds up to six choices and removes down to three', async () => {
    const form = renderForm('multi-choice');
    const add = screen.getByRole('button', { name: 'Add choice' });
    await userEvent.click(add);
    expect(form.current().choices).toHaveLength(6);
    expect(add).toBeDisabled();
    for (const number of [6, 5, 4]) {
      await userEvent.click(screen.getByRole('button', { name: `Remove choice ${number}` }));
    }
    expect(form.current().choices).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Remove choice 1' })).toBeDisabled();
  });

  it('says in plain words when too few or all choices are right', async () => {
    const form = renderForm('multi-choice');
    const [apple, bread, banana, egg, melon] = correctBoxes();
    await userEvent.click(banana!);
    await userEvent.click(melon!);
    expect(form.checks()).toEqual(['editor.checks.twoCorrect']);
    for (const box of [bread!, banana!, egg!, melon!]) await userEvent.click(box);
    expect(apple).toBeChecked();
    expect(form.checks()).toEqual(['editor.checks.oneWrong']);
  });

  it('changes nothing when read-only', () => {
    renderForm('multi-choice', { readOnly: true });
    for (const box of correctBoxes()) expect(box).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Add choice' })).toBeNull();
  });
});
