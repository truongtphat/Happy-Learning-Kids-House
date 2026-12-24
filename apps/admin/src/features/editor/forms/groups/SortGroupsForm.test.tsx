import '../../../../shared/i18n/i18n';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderForm } from '../../testing/render-form';

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));

describe('SortGroupsForm', () => {
  it('changes the name of a group and the group of an item', async () => {
    const form = renderForm('sort-groups');
    await userEvent.type(screen.getByLabelText('Group 1 name (English)'), '!');
    await userEvent.selectOptions(screen.getByLabelText('Item 1 belongs to'), '2. Food');
    expect(form.current().groups[0]?.label).toMatchObject({ en: 'Animals!' });
    expect(form.current().items[0]?.group).toBe('g2');
    expect(form.checks()).toEqual([]);
  });

  it('asks for an item in a new group, and the next item goes there', async () => {
    const form = renderForm('sort-groups');
    await click('Add group');
    expect(screen.getByRole('button', { name: 'Add group' })).toBeDisabled();
    expect(form.checks()).toContain('editor.checks.emptyGroup');
    await click('Add item');
    expect(form.current().items.at(-1)?.group).toBe('g3');
    expect(form.checks()).not.toContain('editor.checks.emptyGroup');
  });

  it('keeps the items of a removed group', async () => {
    const form = renderForm('sort-groups');
    await click('Add group');
    await click('Remove group 1');
    expect(form.current().groups.map(({ id }) => id)).toEqual(['g2', 'g3']);
    expect(form.current().items.map(({ group }) => group)).toEqual(['g2', 'g2', 'g2', 'g2']);
    expect(screen.getByRole('button', { name: 'Remove group 1' })).toBeDisabled();
  });

  it('keeps between three and eight items', async () => {
    const form = renderForm('sort-groups');
    for (let count = 4; count < 8; count += 1) await click('Add item');
    expect(form.current().items).toHaveLength(8);
    expect(screen.getByRole('button', { name: 'Add item' })).toBeDisabled();
    for (let count = 8; count > 3; count -= 1) await click('Remove item 1');
    expect(screen.getByRole('button', { name: 'Remove item 1' })).toBeDisabled();
  });

  it('changes nothing when read-only', () => {
    renderForm('sort-groups', { readOnly: true });
    expect(screen.getByLabelText('Item 1 belongs to')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Add item' })).toBeNull();
  });
});
