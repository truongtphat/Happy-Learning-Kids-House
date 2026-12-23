// Serves the built kids app over https and passes /api on to the local API.
// Only the kids app is reachable from the network: the staff part of the API is refused.
import { createReadStream, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { createRequire } from 'node:module';
import path from 'node:path';

const [dir, ip, port] = process.argv.slice(2);
const appDir = path.resolve(dir, 'app');
const { renderUnicodeCompact } = createRequire(
  new URL('../../../../apps/kids/package.json', import.meta.url),
)('uqr');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.webm': 'audio/webm',
};

function passToApi(request, response, apiPath) {
  const headers = { ...request.headers, host: 'localhost:5080' };
  // The API knows the kids app by its usual local address.
  if (headers.origin) headers.origin = 'http://localhost:5173';
  const call = http.request(
    { host: 'localhost', port: 5080, path: apiPath, method: request.method, headers },
    (answer) => {
      const cookies = answer.headers['set-cookie'];
      if (cookies) {
        answer.headers['set-cookie'] = cookies.map((cookie) =>
          cookie.replace(/path=\//i, 'path=/api/'),
        );
      }
      response.writeHead(answer.statusCode, answer.headers);
      answer.pipe(response);
    },
  );
  call.on('error', () => response.writeHead(502).end());
  request.pipe(call);
}

function fileFor(pathname) {
  const file = path.join(appDir, pathname);
  const isInside = file.startsWith(appDir + path.sep);
  const isFile = isInside && statSync(file, { throwIfNoEntry: false })?.isFile();
  return isFile ? file : path.join(appDir, 'index.html');
}

function answer(request, response) {
  let url;
  let pathname;
  try {
    url = new URL(request.url, `https://${ip}`);
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return response.writeHead(400).end();
  }
  if (pathname.startsWith('/api/')) {
    const isStaff = /^\/api\/+staff(\/|$)/i.test(pathname);
    return isStaff
      ? response.writeHead(404).end()
      : passToApi(request, response, url.pathname.slice('/api'.length) + url.search);
  }
  if (pathname.includes('\0')) return response.writeHead(400).end();
  const file = fileFor(pathname);
  response.writeHead(200, {
    'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  createReadStream(file).pipe(response);
}

https
  .createServer(
    { key: readFileSync(path.join(dir, 'key.pem')), cert: readFileSync(path.join(dir, 'cert.pem')) },
    answer,
  )
  .listen(Number(port), ip, () => {
    const address = `https://${ip}:${port}`;
    console.log(`${renderUnicodeCompact(address)}\n${address}`);
  });
