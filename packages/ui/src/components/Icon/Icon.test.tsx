import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Icon } from './Icon';

describe('Icon', () => {
  it('draws the named icon, hidden from screen readers', () => {
    const { container } = render(<Icon name="play" />);
    const icon = container.querySelector('svg[data-icon="play"]');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon?.querySelector('path')).not.toBeNull();
  });

  it('can follow the text size', () => {
    const { container } = render(<Icon name="star" size="1em" />);
    expect(container.querySelector('svg')).toHaveAttribute('width', '1em');
  });
});
