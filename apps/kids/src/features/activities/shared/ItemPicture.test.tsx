import '../../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { itemName } from './item-name';
import { ItemPicture } from './ItemPicture';

const assetUrl = (file: string) => `/packs/x/${file}`;

describe('ItemPicture', () => {
  it('shows the emoji symbol', () => {
    render(<ItemPicture item={{ label: 'apple', symbol: '🍎' }} assetUrl={assetUrl} />);
    expect(screen.getByText('🍎')).toHaveAttribute('aria-hidden', 'true');
  });

  it('prefers the image', () => {
    const { container } = render(
      <ItemPicture item={{ label: 'cat', image: 'cat.webp', symbol: '🐱' }} assetUrl={assetUrl} />,
    );
    const image = container.querySelector('img');
    expect(image).toHaveAttribute('src', '/packs/x/cat.webp');
    expect(image).toHaveAttribute('alt', '');
  });

  it('renders nothing without a picture', () => {
    const { container } = render(<ItemPicture item={{ label: 'cat' }} assetUrl={assetUrl} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('itemName translates', () => {
    expect(itemName({ label: { en: 'cat', vi: 'con mèo' } }, 'vi')).toBe('con mèo');
  });
});
