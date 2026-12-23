import { buildScene } from '@dreamylearn/lesson-schema/testing/scene';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LessonFrame, type LessonFrameProps } from './LessonFrame';

const props: LessonFrameProps = {
  topBar: 'top',
  nunu: { pose: 'think', label: 'Nunu', happy: false },
  question: { text: <h1>How many?</h1>, action: <button type="button">Listen</button> },
  activityId: 'a1',
  children: <button type="button">7</button>,
  bottomBar: 'bottom',
};
const pictureUrl = (file: string) => `/scene/${file}`;
const pictures = () => [...document.images].map((image) => image.getAttribute('src'));

describe('LessonFrame', () => {
  it('has the plain screen without a scene', () => {
    render(<LessonFrame {...props} />);
    expect(document.querySelector('[data-lesson-card]')).toBeNull();
    expect(pictures()).toEqual(['/art/nunu/think-v1.webp']);
    expect(screen.getByRole('heading', { name: 'How many?' })).toBeVisible();
  });

  it('puts question, listen button and answers on the card of a scene', () => {
    render(<LessonFrame {...props} lessonScene={{ scene: buildScene(), pictureUrl }} />);
    const card = document.querySelector('[data-lesson-card]');
    expect(card).toContainElement(screen.getByRole('heading', { name: 'How many?' }));
    expect(card).toContainElement(screen.getByRole('button', { name: 'Listen' }));
    expect(card).toContainElement(screen.getByRole('button', { name: '7' }));
    expect(card).not.toContainElement(document.querySelector('[data-nunu]'));
    expect(pictures()).toEqual(
      expect.arrayContaining(['/scene/background.webp', '/scene/bird.webp']),
    );
    // Only Nunu has a name; the scenery and the friends are decoration.
    expect(screen.getAllByRole('img')).toHaveLength(1);
  });

  it('keeps the space while the scene is loading', () => {
    render(<LessonFrame {...props} lessonScene={{ pictureUrl }} />);
    expect(document.querySelector('[data-lesson-card]')).not.toBeNull();
    expect(pictures()).toEqual(['/art/nunu/think-v1.webp']);
  });

  it('cheers only while celebrating', () => {
    const lessonScene = { scene: buildScene(), pictureUrl };
    const { rerender } = render(<LessonFrame {...props} lessonScene={lessonScene} />);
    expect(document.querySelector('[data-cheer]')).toBeNull();
    rerender(<LessonFrame {...props} lessonScene={lessonScene} celebrating />);
    expect(document.querySelector('[data-cheer="petals"]')).not.toBeNull();
  });
});
