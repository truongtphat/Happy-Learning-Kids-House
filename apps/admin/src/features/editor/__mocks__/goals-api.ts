import { vi } from 'vitest';

/** For every test that shows the editor but is not about goals. */
export const loadGoals = vi.fn(() => Promise.resolve({ ok: true, data: [] }));
