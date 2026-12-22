import '../../../shared/i18n/i18n';

import type { DragMatchActivity } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { ActivityViewProps } from '../../lesson-player/template';
import type { MatchAnswer } from './drag-match-answer';
import { DragMatchView } from './DragMatchView';

const activity = SAMPLE_ACTIVITIES['drag-match'] as DragMatchActivity;
const assetUrl = (file: string) => `/packs/x/${file}`;

function renderView(overrides: Partial<ActivityViewProps<DragMatchActivity, MatchAnswer>> = {}) {
  const props: ActivityViewProps<DragMatchActivity, MatchAnswer> = {
    activity,
    answer: {},
    onAnswerChange: vi.fn(),
    result: 'none',
    contentLanguage: 'en',
    uiLanguage: 'en',
    assetUrl,
    playAudio: vi.fn(async () => false),
    ...overrides,
  };
  const view = render(<DragMatchView {...props} />);
  return { props, ...view };
}

function itemButton(container: HTMLElement, id: string) {
  return container.querySelector<HTMLButtonElement>(`[data-item-id="${id}"]`);
}

function targetButton(container: HTMLElement, id: string) {
  return container.querySelector<HTMLButtonElement>(`[data-target-id="${id}"]`);
}

describe('DragMatchView', () => {
  it('tap an item, then a target', async () => {
    const user = userEvent.setup();
    const { container, props } = renderView();

    await user.click(itemButton(container, 'p1') as HTMLElement);
    expect(itemButton(container, 'p1')).toHaveAttribute('aria-pressed', 'true');

    await user.click(targetButton(container, 'p2') as HTMLElement);
    expect(props.onAnswerChange).toHaveBeenCalledWith({ p1: 'p2' });
  });

  it('tap a filled target to take the item back', async () => {
    const user = userEvent.setup();
    const { container, props } = renderView({ answer: { p1: 'p2' } });

    // It keeps its spot, but can't be placed twice.
    expect(itemButton(container, 'p1')).toBeDisabled();
    const filledTarget = screen.getByRole('button', { name: 'cat, on dog' });
    await user.click(filledTarget);
    expect(props.onAnswerChange).toHaveBeenCalledWith({});
  });

  it('drag an item onto a target', () => {
    if (!document.elementFromPoint) {
      document.elementFromPoint = () => null;
    }
    if (!HTMLElement.prototype.setPointerCapture) {
      HTMLElement.prototype.setPointerCapture = () => undefined;
    }
    const { container, props } = renderView();
    const targetP2 = targetButton(container, 'p2') as HTMLElement;
    vi.spyOn(document, 'elementFromPoint').mockReturnValue(targetP2);

    const itemP1 = itemButton(container, 'p1') as HTMLElement;
    fireEvent.pointerDown(itemP1, { clientX: 0, clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(itemP1, { clientX: 50, clientY: 80, pointerId: 1 });
    fireEvent.pointerUp(itemP1, { clientX: 50, clientY: 80, pointerId: 1 });

    expect(props.onAnswerChange).toHaveBeenCalledWith({ p1: 'p2' });
    vi.restoreAllMocks();
  });

  it('marks only the wrong places', () => {
    const base = activity.pairs[0]!;
    const three = { ...activity, pairs: [...activity.pairs, { ...base, id: 'p3' }] };
    const { container } = renderView({
      activity: three,
      answer: { p1: 'p2', p2: 'p1', p3: 'p3' },
      result: 'retry',
    });
    const isMarked = (id: string) =>
      targetButton(container, id)?.querySelector('[data-icon="again"]') !== null;
    expect(['p1', 'p2', 'p3'].map(isMarked)).toEqual([true, true, false]);
    expect(targetButton(container, 'p1')).toHaveAccessibleName(/Try again/);
  });

  it('locked after a correct answer', () => {
    const { container } = renderView({ result: 'correct' });
    const buttons = container.querySelectorAll('button');
    expect(buttons.length).toBeGreaterThan(0);
    buttons.forEach((button) => expect(button).toBeDisabled());
  });

  it('targets are not in answer order', () => {
    const { container } = renderView();
    const order = Array.from(container.querySelectorAll('[data-target-id]')).map((element) =>
      element.getAttribute('data-target-id'),
    );
    expect(order).not.toEqual(['p1', 'p2']);
  });
});
