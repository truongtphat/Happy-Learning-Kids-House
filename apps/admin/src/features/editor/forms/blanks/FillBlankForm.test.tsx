import '../../../../shared/i18n/i18n';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderForm } from '../../testing/render-form';

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const field = (name: string) => screen.getByLabelText<HTMLInputElement>(name);

async function write(name: string, text: string) {
  await userEvent.clear(field(name));
  await userEvent.type(field(name), text);
}

describe('FillBlankForm', () => {
  it('makes a blank of the marked word', async () => {
    const form = renderForm('fill-blank');
    const sentence = field('Sentence (English)');
    const start = sentence.value.indexOf('fly');
    sentence.focus();
    sentence.setSelectionRange(start, start + 3);
    await click('Make it a blank (English)');
    expect(form.current().text).toMatchObject({ en: 'The {b1} can {b3}. The {b2} can swim.' });
    expect(form.current().blanks[2]).toEqual({ id: 'b3', answer: { en: 'fly' } });
    expect(form.checks()).toContain('editor.checks.blankOnce');
    expect(screen.getByRole('button', { name: 'Make it a blank (English)' })).toBeDisabled();
  });

  it('changes an answer and a wrong tile', async () => {
    const form = renderForm('fill-blank');
    await write('Blank 1 answer (English)', 'plane');
    await write('Wrong tile 1 text (English)', 'moon');
    expect(form.current().blanks[0]?.answer).toMatchObject({ en: 'plane' });
    expect(form.current().extra).toEqual([{ en: 'moon', vi: 'Đèn' }]);
    expect(form.checks()).toEqual([]);
  });

  it('removes a blank down to one, and its word returns', async () => {
    const form = renderForm('fill-blank');
    await click('Remove blank 2');
    expect(form.current().text).toMatchObject({ en: 'The {b1} can fly. The fish can swim.' });
    expect(screen.queryByRole('button', { name: /Remove blank/ })).toBeNull();
    await click('Remove wrong tile 1');
    expect(form.checks()).toEqual(['editor.checks.tileCount']);
  });

  it('has room for six tiles', async () => {
    const form = renderForm('fill-blank');
    for (let count = 3; count < 6; count += 1) await click('Add wrong tile');
    expect(form.current().extra).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Add wrong tile' })).toBeDisabled();
  });

  it('says in plain words what is wrong with letters and numbers', async () => {
    const form = renderForm('fill-blank');
    await userEvent.selectOptions(field('Children answer with'), 'Letters');
    expect(new Set(form.checks())).toEqual(new Set(['editor.checks.oneLetter']));
    await userEvent.selectOptions(field('Children answer with'), 'A number');
    expect(new Set(form.checks())).toEqual(new Set(['editor.checks.numberRange']));
    expect(screen.queryByRole('button', { name: 'Add wrong tile' })).toBeNull();
    await write('Blank 1 answer (English)', '12');
    await write('Blank 1 answer (Vietnamese)', '12');
    expect(form.checks()).toEqual([]);
  });

  it('changes nothing when read-only', () => {
    renderForm('fill-blank', { readOnly: true });
    expect(field('Children answer with')).toBeDisabled();
    expect(screen.queryByRole('button', { name: /blank|tile/ })).toBeNull();
  });
});
