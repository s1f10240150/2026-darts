const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const root = path.resolve(__dirname, '../dist');
const prefix = '/scoreboard/';
const port = Number(process.env.PORT || 4301);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const pageRoute = ['/', '/manual', '/manual/'].includes(url.pathname);
  const rootAsset = /^\/(?:assets\/|[^/]+\.(?:js|css|ico)$)/.test(url.pathname);
  if (!pageRoute && !rootAsset && !url.pathname.startsWith(prefix)) { res.writeHead(404); res.end('Not found'); return; }
  let relative;
  try { relative = pageRoute ? 'index.html' : decodeURIComponent(url.pathname.slice(rootAsset ? 1 : prefix.length)); } catch { res.writeHead(400); res.end(); return; }
  const file = path.resolve(root, relative || 'index.html');
  if (!file.startsWith(root + path.sep)) { res.writeHead(404); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    if (path.extname(file) === '.html') data = Buffer.from(data.toString().replace('<base href="/">', `<base href="${url.pathname.startsWith(prefix) ? prefix : (url.pathname.replace(/\/$/, '') || '/')}">`).replace(/(src|href)="([^"/]+\.(?:js|css|ico))"/g, `$1="${prefix}$2"`));
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' });
    res.end(data);
  });
}).listen(port, '0.0.0.0', () => {
  for (const addresses of Object.values(os.networkInterfaces())) {
    for (const address of addresses || []) if (address.family === 'IPv4' && !address.internal) console.log(`共有URL: http://${address.address}:${port}/scoreboard/`);
  }
  console.log(`このPC: http://localhost:${port}/scoreboard/`);
});
