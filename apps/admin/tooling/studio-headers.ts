import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Plugin } from 'vite';

export type StudioAddresses = { apiUrl?: string; kidsOrigin?: string };

const CONNECT_RULE = "connect-src 'self'";
const FRAME_RULE = "frame-src 'none'";

/** Allows calls to the API and showing the kids app; both stay closed when no address is set. */
export function withAddresses(headers: string, { apiUrl, kidsOrigin }: StudioAddresses): string {
  for (const rule of [CONNECT_RULE, FRAME_RULE]) {
    if (!headers.includes(rule)) throw new Error(`_headers must contain ${rule}`);
  }
  return headers
    .replace(CONNECT_RULE, apiUrl ? `${CONNECT_RULE} ${new URL(apiUrl).origin}` : CONNECT_RULE)
    .replace(FRAME_RULE, kidsOrigin ? `frame-src ${new URL(kidsOrigin).origin}` : FRAME_RULE);
}

export function studioHeaders(addresses: StudioAddresses): Plugin {
  let publicDir = '';
  return {
    name: 'studio-headers',
    apply: 'build',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    async writeBundle({ dir }) {
      const headers = await readFile(path.join(publicDir, '_headers'), 'utf8');
      await writeFile(path.join(dir ?? 'dist', '_headers'), withAddresses(headers, addresses));
    },
  };
}
