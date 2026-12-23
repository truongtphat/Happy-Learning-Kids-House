import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { QuietScreen } from './QuietScreen';

describe('QuietScreen', () => {
  it('has one title, names Nunu once and offers one button', () => {
    render(
      <QuietScreen
        pose="sleep"
        nunuLabel="Nunu is sleeping"
        title="See you tomorrow!"
        message="Nunu is going to sleep."
      >
        <button type="button">Home</button>
      </QuietScreen>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('See you tomorrow!');
    // The map is decoration, so Nunu is the only named picture.
    expect(screen.getAllByRole('img').map((image) => image.getAttribute('alt'))).toEqual([
      'Nunu is sleeping',
    ]);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
