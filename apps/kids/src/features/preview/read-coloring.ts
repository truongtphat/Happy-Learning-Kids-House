import { validateArtCorner } from '@dreamylearn/lesson-schema';

import type { OpenDesk } from '../art-corner/desk/open-desk';

export type ColoringMessage = { name?: unknown; lines?: unknown; boxes?: unknown; sizes?: unknown };

export type ColoringPreview = { ok: true; value: OpenDesk } | { ok: false; errors: string[] };

/** The picture may still wait for its name, so only the crayons have to be complete. */
export function readColoring({ name, lines, boxes, sizes }: ColoringMessage): ColoringPreview {
  const corner = validateArtCorner({ schemaVersion: 1, pictures: [], boxes, sizes });
  if (!corner.ok) return { ok: false, errors: corner.errors };
  if (!(lines instanceof Blob)) return { ok: false, errors: ['lines: must be a picture'] };
  return {
    ok: true,
    value: { corner: corner.value, drawing: buildStart(name, lines) },
  };
}

function buildStart(name: unknown, lines: Blob): OpenDesk['drawing'] {
  const { en, vi } = (name ?? {}) as { en?: unknown; vi?: unknown };
  const hasNames = typeof en === 'string' && typeof vi === 'string' && en !== '' && vi !== '';
  return {
    id: 'preview',
    childId: 'preview',
    pictureId: null,
    name: hasNames ? { en, vi } : null,
    lines,
  };
}
