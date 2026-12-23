import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Plugin } from 'vite';

const FRAME_RULE = "frame-ancestors 'none'";

/** Lets only the Studio embed `/preview`; every other page still refuses to be embedded. */
export function withPreviewRule(headers: string, studioOrigin: string | undefined): string {
  if (!studioOrigin) return headers;
  if (new URL(studioOrigin).origin !== studioOrigin) {
    throw new Error('VITE_ADMIN_ORIGIN must be an origin, such as https://studio.example.com');
  }
  const policy = /^\s*Content-Security-Policy: (.+)$/m.exec(headers)?.[1];
  if (!policy?.includes(FRAME_RULE)) throw new Error(`_headers must contain ${FRAME_RULE}`);
  // Two policies on one page add up, so the general one is removed ("!") first.
  return `${headers.trimEnd()}

/preview
  ! Content-Security-Policy
  Content-Security-Policy: ${policy.replace(FRAME_RULE, `frame-ancestors ${studioOrigin}`)}
`;
}

export function previewHeaders(studioOrigin: string | undefined): Plugin {
  let publicDir = '';
  return {
    name: 'preview-headers',
    apply: 'build',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    async writeBundle({ dir }) {
      const headers = await readFile(path.join(publicDir, '_headers'), 'utf8');
      await writeFile(path.join(dir ?? 'dist', '_headers'), withPreviewRule(headers, studioOrigin));
    },
  };
}
