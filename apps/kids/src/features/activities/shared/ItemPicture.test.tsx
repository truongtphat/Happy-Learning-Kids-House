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

  it('lets a group of symbols wrap, but not one joined emoji', () => {
    const { container } = render(
      <>
        <ItemPicture item={{ label: '5 stars', symbol: '⭐⭐⭐⭐⭐' }} assetUrl={assetUrl} />
        <ItemPicture item={{ label: 'family', symbol: '👨‍👩‍👧' }} assetUrl={assetUrl} />
      </>,
    );
    const [stars, family] = container.children;
    expect(stars).toHaveClass('wrap-anywhere');
    expect(family).not.toHaveClass('wrap-anywhere');
  });

  it('keeps the parts of a group apart', () => {
    render(<ItemPicture item={{ label: '1 and 3', symbol: '🐟 🐟🐟🐟' }} assetUrl={assetUrl} />);
    expect(screen.getByText('🐟')).toBeInTheDocument();
    expect(screen.getByText('🐟🐟🐟')).toBeInTheDocument();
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
