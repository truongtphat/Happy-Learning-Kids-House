import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { FilterButtons } from './FilterButtons';
import { SearchField } from './SearchField';

describe('FilterButtons', () => {
  it('marks the chosen filter, shows counts and reports a change', async () => {
    const onChange = vi.fn();
    render(
      <FilterButtons
        label="Status"
        value="all"
        onChange={onChange}
        options={[
          { value: 'all', label: 'All', count: 26 },
          { value: 'draft', label: 'Draft', count: 0 },
        ]}
      />,
    );
    expect(screen.getByRole('button', { name: 'All 26' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Draft 0' }));
    expect(onChange).toHaveBeenCalledWith('draft');
  });
});

describe('SearchField', () => {
  it('has a name and reports typing', async () => {
    const onChange = vi.fn();
    render(<SearchField label="Find a lesson" value="" onChange={onChange} />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Find a lesson' }), 'a');
    expect(onChange).toHaveBeenCalledWith('a');
  });
});
