import { readFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Plugin } from 'vite';

const CONNECT_RULE = "connect-src 'self'";
const FRAME_RULE = "frame-ancestors 'none'";

type HeaderAddresses = { apiUrl?: string; studioOrigin?: string };

/** Allows calls to the API; without an address the app can only reach itself. */
export function withApiAddress(headers: string, apiUrl: string | undefined): string {
  if (!headers.includes(CONNECT_RULE)) throw new Error(`_headers must contain ${CONNECT_RULE}`);
  return apiUrl
    ? headers.replace(CONNECT_RULE, `${CONNECT_RULE} ${new URL(apiUrl).origin}`)
    : headers;
}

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

/** The headers a page gets, as Cloudflare Pages reads the file: every matching rule, in order. */
export function headersFor(file: string, pathname: string): Record<string, string> {
  const result: Record<string, string> = {};
  let applies = false;
  for (const line of file.split(/\r?\n/)) {
    const text = line.trim();
    if (text === '') continue;
    if (!/^\s/.test(line)) {
      applies = text === '/*' || text === pathname;
      continue;
    }
    if (!applies) continue;
    if (text.startsWith('! ')) {
      delete result[text.slice(2)];
      continue;
    }
    const name = text.slice(0, text.indexOf(':'));
    const value = text.slice(name.length + 1).trim();
    result[name] = result[name] ? `${result[name]}, ${value}` : value;
  }
  return result;
}

export function kidsHeaders({ apiUrl, studioOrigin }: HeaderAddresses): Plugin {
  let publicDir = '';
  let outDir = '';
  return {
    name: 'kids-headers',
    configResolved(config) {
      publicDir = config.publicDir;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async writeBundle({ dir }) {
      const headers = await readFile(path.join(publicDir, '_headers'), 'utf8');
      await writeFile(
        path.join(dir ?? 'dist', '_headers'),
        withPreviewRule(withApiAddress(headers, apiUrl), studioOrigin),
      );
    },
    // `vite preview` answers with the real headers, so the browser tests run under them.
    configurePreviewServer(server) {
      const file = readFileSync(path.join(outDir, '_headers'), 'utf8');
      server.middlewares.use((request, response, next) => {
        const { pathname } = new URL(request.url ?? '/', 'http://localhost');
        for (const [name, value] of Object.entries(headersFor(file, pathname))) {
          response.setHeader(name, value);
        }
        next();
      });
    },
  };
}
