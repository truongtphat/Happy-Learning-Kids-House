import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { NunuPicture } from './NunuPicture';

describe('NunuPicture', () => {
  it('shows the pose with its label and a stable size', () => {
    render(<NunuPicture pose="clap" label="Nunu is clapping" />);
    const picture = screen.getByRole('img', { name: 'Nunu is clapping' });
    expect(picture).toHaveAttribute('src', '/art/nunu/clap-v1.webp');
    expect(picture).toHaveAttribute('width', '266');
    expect(picture).toHaveAttribute('height', '480');
  });

  it('is hidden from screen readers without a label', () => {
    render(<NunuPicture pose="stand" label="" />);
    expect(screen.queryByRole('img')).toBeNull();
  });
});
