import '../../../../shared/i18n/i18n';

import {
  type Activity,
  type SequenceActivity,
  validateLessonPack,
} from '@dreamylearn/lesson-schema';
import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SequenceForm } from './SequenceForm';

const sample = SAMPLE_ACTIVITIES.sequence as SequenceActivity;

function isValidWith(activity: Activity): boolean {
  return validateLessonPack(buildLessonPack({ activities: [activity] })).ok;
}

describe('SequenceForm', () => {
  it('moves an item down and reports the new order', () => {
    const onChange = vi.fn();
    render(<SequenceForm activity={sample} readOnly={false} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Move item 1 down' }));

    const patch = onChange.mock.calls.at(-1)?.[0];
    expect(patch.items.map((item: { id: string }) => item.id)).toEqual([
      sample.items[1]?.id,
      sample.items[0]?.id,
      sample.items[2]?.id,
    ]);
    expect(isValidWith({ ...sample, ...patch })).toBe(true);
  });

  it('disables move up on the first item and move down on the last', () => {
    render(<SequenceForm activity={sample} readOnly={false} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Move item 1 up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move item 3 down' })).toBeDisabled();
  });

  it('disables remove at three items and add at five', () => {
    const { rerender } = render(
      <SequenceForm activity={sample} readOnly={false} onChange={vi.fn()} />,
    );

    for (const button of screen.getAllByRole('button', { name: /Remove item/ })) {
      expect(button).toBeDisabled();
    }
    expect(screen.getByRole('button', { name: 'Add item' })).toBeEnabled();

    const five = {
      ...sample,
      items: [...sample.items, { id: 'i4', label: '4' }, { id: 'i5', label: '5' }],
    };
    rerender(<SequenceForm activity={five} readOnly={false} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Add item' })).toBeDisabled();
  });

  it('disables every control when read-only', () => {
    render(<SequenceForm activity={sample} readOnly onChange={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Add item' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Move item/ })).toBeNull();
    expect(screen.getByLabelText('Item 1 text')).toBeDisabled();
  });
});
