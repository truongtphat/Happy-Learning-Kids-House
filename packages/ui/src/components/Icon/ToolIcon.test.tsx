import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TOOL_ICON_PATHS, type ToolIconName } from './tool-icon-paths';
import { ToolIcon } from './ToolIcon';

describe('ToolIcon', () => {
  it.each(Object.keys(TOOL_ICON_PATHS) as ToolIconName[])(
    'draws %s, hidden from readers',
    (name) => {
      const { container } = render(<ToolIcon name={name} />);
      const icon = container.querySelector(`svg[data-icon="${name}"]`);
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon?.childElementCount).toBeGreaterThan(0);
    },
  );
});
