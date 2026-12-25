import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PictureOrigins } from './PictureOrigins';

vi.mock('./MediaPicture', () => ({
  MediaPicture: ({ mediaId }: { mediaId: string }) => <span>picture {mediaId}</span>,
}));

const fromLibrary = { file: 'a.webp', mediaId: 'm1', source: null, drawnWith: null };

describe('PictureOrigins', () => {
  it('tells where an upload comes from, in the plain words of its maker', () => {
    const upload = {
      file: 'b.webp',
      mediaId: 'm2',
      source: '<b>Own</b> work',
      drawnWith: 'Gemini',
    };
    render(<PictureOrigins pictures={[fromLibrary, upload]} />);
    expect(screen.getByText('Source: <b>Own</b> work')).toBeInTheDocument();
    expect(screen.getByText('Drawn with: Gemini')).toBeInTheDocument();
    expect(screen.getByText('picture m2')).toBeInTheDocument();
    expect(screen.queryByText('picture m1')).not.toBeInTheDocument();
  });

  it('is not there without uploads', () => {
    const { container } = render(<PictureOrigins pictures={[fromLibrary]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
