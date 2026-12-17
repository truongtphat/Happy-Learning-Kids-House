import '../../../../shared/i18n/i18n';

import {
  type Activity,
  type DragMatchActivity,
  validateLessonPack,
} from '@dreamylearn/lesson-schema';
import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DragMatchForm } from './DragMatchForm';

const sample = SAMPLE_ACTIVITIES['drag-match'] as DragMatchActivity;

function isValidWith(activity: Activity): boolean {
  return validateLessonPack(buildLessonPack({ activities: [activity] })).ok;
}

describe('DragMatchForm', () => {
  it('edits a pair item label and reports a schema-valid activity', () => {
    const onChange = vi.fn();
    render(<DragMatchForm activity={sample} readOnly={false} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Pair 1 item'), { target: { value: 'Cow' } });

    const patch = onChange.mock.calls.at(-1)?.[0];
    expect(patch.pairs[0].item.label).toBe('Cow');
    expect(patch.pairs[0].id).toBe(sample.pairs[0]?.id);
    expect(isValidWith({ ...sample, ...patch })).toBe(true);
  });

  it('adds a pair with the next free id', () => {
    const onChange = vi.fn();
    const two = { ...sample, pairs: sample.pairs.slice(0, 2) };
    render(<DragMatchForm activity={two} readOnly={false} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add pair' }));

    const patch = onChange.mock.calls.at(-1)?.[0];
    expect(patch.pairs).toHaveLength(3);
    expect(new Set(patch.pairs.map((pair: { id: string }) => pair.id)).size).toBe(3);
  });

  it('disables add at four pairs and remove at two', () => {
    const { rerender } = render(
      <DragMatchForm
        activity={{ ...sample, pairs: sample.pairs.slice(0, 2) }}
        readOnly={false}
        onChange={vi.fn()}
      />,
    );

    for (const button of screen.getAllByRole('button', { name: /Remove pair/ })) {
      expect(button).toBeDisabled();
    }
    expect(screen.getByRole('button', { name: 'Add pair' })).toBeEnabled();

    rerender(
      <DragMatchForm
        activity={{
          ...sample,
          pairs: [
            ...sample.pairs,
            ...sample.pairs.map((pair) => ({ ...pair, id: `${pair.id}x` })).slice(0, 2),
          ],
        }}
        readOnly={false}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Add pair' })).toBeDisabled();
  });

  it('hides the editing controls when read-only', () => {
    render(<DragMatchForm activity={sample} readOnly onChange={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Add pair' })).toBeNull();
    expect(screen.getByLabelText('Pair 1 item')).toBeDisabled();
  });
});
