import '../../../../shared/i18n/i18n';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderForm } from '../../testing/render-form';

const button = (name: string) => screen.getByRole('button', { name });
const field = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const chooseKind = (kind: string) => userEvent.selectOptions(field('Kind of answer'), kind);

describe('ShortAnswerForm', () => {
  it('changes, adds and removes a right answer', async () => {
    const form = renderForm('short-answer');
    await userEvent.type(field('Right answers (English), answer 1'), 's');
    await userEvent.click(button('Right answers (English), Remove answer 2'));
    await userEvent.click(button('Right answers (Vietnamese), Add answer'));
    expect(form.current().accepted).toEqual({ en: ['goats'], vi: ['dê', 'con dê', '…'] });
    expect(form.checks()).toEqual(['editor.checks.viMissing']);
    expect(screen.queryByRole('button', { name: /English.*Remove/ })).toBeNull();
  });

  it('says that nobody can read what a child types, for both kinds', async () => {
    renderForm('short-answer');
    const promise = 'The child’s text is not saved. You cannot read it.';
    expect(screen.getByText(promise)).toBeInTheDocument();
    await chooseKind('Own words, no right or wrong');
    expect(screen.getByText(promise)).toBeInTheDocument();
  });

  it('keeps between one and eight answers of up to 40 letters', async () => {
    const form = renderForm('short-answer');
    for (let count = 2; count < 8; count += 1)
      await userEvent.click(button('Right answers (English), Add answer'));
    expect(form.current().accepted?.en).toHaveLength(8);
    expect(button('Right answers (English), Add answer')).toBeDisabled();
    expect(field('Right answers (English), answer 1')).toHaveAttribute('maxlength', '40');
  });

  it('asks for a sample with own words, and for a question that counts', async () => {
    const form = renderForm('short-answer');
    await chooseKind('Own words, no right or wrong');
    expect(form.current().accepted).toBeUndefined();
    expect(form.checks()).toContain('editor.checks.enMissing');
    await userEvent.clear(field('Possible answer (English)'));
    await userEvent.type(field('Possible answer (English)'), 'I like to swim.');
    await userEvent.type(field('Possible answer (Vietnamese)'), 'Con thích bơi.');
    expect(form.checks()).toEqual(['editor.checks.needsRight']);
  });

  it('asks for right answers again when the kind goes back', async () => {
    const form = renderForm('short-answer');
    await chooseKind('Own words, no right or wrong');
    await chooseKind('There is a right answer');
    expect(form.current().sample).toBeUndefined();
    expect(form.checks()).toEqual(['editor.checks.enMissing', 'editor.checks.viMissing']);
  });

  it('changes nothing when read-only', () => {
    renderForm('short-answer', { readOnly: true });
    expect(field('Right answers (English), answer 1')).toBeDisabled();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
