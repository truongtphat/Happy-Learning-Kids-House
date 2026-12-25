// A real local site at the Studio's address: browsers block a frame in a page that is faked by the test.
import { createServer } from 'node:http';

const [port] = process.argv.slice(2);
const KIDS_ORIGIN = 'http://localhost:4173';
const FRAMED_PATHS = ['/preview', '/', '/map'];

const frame = (path) =>
  `<iframe src="${KIDS_ORIGIN}${path}" style="border:0;width:100vw;height:100dvh;display:block"></iframe>`;

/** Keeps every message of the preview, as the scene editor listens to them. */
const EDITOR = `<meta name="viewport" content="width=device-width"><body style="margin:0"><script>
  window.messages = [];
  addEventListener('message', ({ data }) => messages.push(data));
</script>${frame('/preview')}`;

createServer(({ url }, response) => {
  response.setHeader('Content-Type', 'text/html');
  response.end(url === '/editor' ? EDITOR : FRAMED_PATHS.includes(url) ? frame(url) : '');
}).listen(Number(port), 'localhost');
