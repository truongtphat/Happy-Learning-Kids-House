import '../../../shared/i18n/i18n';

import type { CountObjectsActivity } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { ActivityViewProps } from '../../lesson-player/template';
import { countObjectsTemplate } from './count-objects-template';
import { CountObjectsView } from './CountObjectsView';

const base = SAMPLE_ACTIVITIES['count-objects'] as CountObjectsActivity;
const assetUrl = (file: string) => `/packs/x/${file}`;

function renderView(
  activity: CountObjectsActivity,
  overrides: Partial<ActivityViewProps<CountObjectsActivity, number | null>> = {},
) {
  const props: ActivityViewProps<CountObjectsActivity, number | null> = {
    activity,
    answer: null,
    onAnswerChange: vi.fn(),
    result: 'none',
    contentLanguage: 'en',
    uiLanguage: 'en',
    assetUrl,
    playAudio: vi.fn(async () => false),
    ...overrides,
  };
  render(<CountObjectsView {...props} />);
  return props;
}

describe('CountObjectsView', () => {
  it('shows the object count times', () => {
    renderView(base);
    const objects = screen.getAllByRole('listitem');
    expect(objects).toHaveLength(3);
    objects.forEach((object) => expect(object).toHaveTextContent('🍎'));
  });

  it('each object has a name for screen readers', () => {
    renderView(base);
    expect(screen.getAllByText('apple')).toHaveLength(3);
  });

  it('objects without a picture show their name', () => {
    renderView({ ...base, object: { label: 'cube' }, count: 2 });
    expect(screen.getAllByText('cube')).toHaveLength(2);
  });

  it('counts objects in the order they are tapped, without answering', async () => {
    const props = renderView(base);
    const apples = screen.getAllByRole('button', { name: 'apple' });
    await userEvent.click(apples[2]!);
    await userEvent.click(apples[0]!);
    expect(apples[2]).toHaveAccessibleName('apple 1');
    expect(apples[0]).toHaveAccessibleName('apple 2');

    await userEvent.click(apples[2]!);
    expect(apples[2]).toHaveAccessibleName('apple');
    expect(apples[0]).toHaveAccessibleName('apple 1');
    expect(props.onAnswerChange).not.toHaveBeenCalled();
  });

  it('tapping a number answers with a number', async () => {
    const props = renderView(base);
    await userEvent.click(screen.getByRole('button', { name: '3' }));
    expect(props.onAnswerChange).toHaveBeenCalledWith(3);
  });

  it('checks the answer', () => {
    expect(countObjectsTemplate.isCorrect(base, 3, 'en')).toBe(true);
    expect(countObjectsTemplate.isCorrect(base, 4, 'en')).toBe(false);
    expect(countObjectsTemplate.isComplete(base, null)).toBe(false);
  });

  it('translates the object name', () => {
    renderView(base, { contentLanguage: 'vi' });
    expect(screen.getAllByText('quả táo')).toHaveLength(3);
  });
});
