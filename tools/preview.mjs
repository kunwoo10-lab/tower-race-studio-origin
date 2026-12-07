import { readFile, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: {
  host: { type: 'string', default: process.env.HOST || '127.0.0.1' },
  port: { type: 'string', default: process.env.PORT || '3000' },
  base: { type: 'string', default: '/' },
  strictPort: { type: 'boolean' },
} });

const staticRoot = await realpath(fileURLToPath(new URL('../docs/', import.meta.url)));
const baseFolder = values.base.split('/').filter(Boolean).join('/');
const base = baseFolder ? `/${baseFolder}/` : '/';
const types = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.svg', 'image/svg+xml'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.mp3', 'audio/mpeg'],
  ['.ogg', 'audio/ogg'],
  ['.wav', 'audio/wav'],
  ['.json', 'application/json; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8'],
]);

createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (!path.startsWith(base)) {
      response.writeHead(404).end('Not found');
      return;
    }

    const name = path.slice(base.length) || 'index.html';
    const file = await realpath(resolve(staticRoot, name));
    const type = types.get(extname(file));
    if (!file.startsWith(staticRoot + sep) || !type) {
      response.writeHead(404).end('Not found');
      return;
    }

    const content = await readFile(file);
    const range = request.headers.range;
    if (range && range.startsWith('bytes=')) {
      const [s, e] = range.slice(6).split('-');
      const start = s === '' ? Math.max(0, content.length - Number(e)) : Number(s);
      const end = e === '' || e === undefined ? content.length - 1 : Math.min(content.length - 1, Number(e));
      if (Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start <= end && end < content.length) {
        const slice = content.subarray(start, end + 1);
        response.writeHead(206, {
          'Content-Type': type,
          'Accept-Ranges': 'bytes',
          'Content-Range': `bytes ${start}-${end}/${content.length}`,
          'Content-Length': slice.length,
          'Cache-Control': 'no-store',
        });
        response.end(request.method === 'HEAD' ? undefined : slice);
        return;
      }
    }
    response.writeHead(200, {
      'Content-Type': type,
      'Accept-Ranges': 'bytes',
      'Content-Length': content.length,
      'Cache-Control': 'no-store',
    });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(Number(values.port), values.host, () => {
  console.log(`타워 레이스 스튜디오 미리보기 http://${values.host}:${values.port}${base}`);
});
