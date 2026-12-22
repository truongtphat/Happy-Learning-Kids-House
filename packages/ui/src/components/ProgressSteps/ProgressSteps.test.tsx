import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ProgressSteps } from './ProgressSteps';

describe('ProgressSteps', () => {
  it('marks done, current and coming steps', () => {
    const { container } = render(<ProgressSteps total={4} done={2} label="3 of 4" />);
    const states = [...container.querySelectorAll('[data-step]')].map((step) =>
      step.getAttribute('data-step'),
    );
    expect(states).toEqual(['done', 'done', 'current', 'ahead']);
    expect(container.querySelectorAll('[data-icon="check"]')).toHaveLength(2);
  });

  it('says the progress in words', () => {
    render(<ProgressSteps total={4} done={2} label="3 of 4" />);
    expect(screen.getByText('3 of 4')).toBeInTheDocument();
  });
});
