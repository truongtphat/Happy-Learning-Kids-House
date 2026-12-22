import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SpeechBubble } from './SpeechBubble';

describe('SpeechBubble', () => {
  it('holds the words and an action', () => {
    render(
      <SpeechBubble action={<button type="button">Listen</button>}>
        <h1>Which one is B?</h1>
      </SpeechBubble>,
    );
    expect(screen.getByRole('heading', { name: 'Which one is B?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Listen' })).toBeInTheDocument();
  });
});
