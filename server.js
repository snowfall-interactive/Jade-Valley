/* ==========================================================
   JADE VALLEY - tiny local server (no packages to install)
   Serves the game and stores accounts in  saves/accounts.json
   inside this folder, so your saves follow the folder and work
   from any browser.

   Start:  node server.js       (or double-click start.bat / start.command)
   Then open  http://localhost:8765   (it opens automatically)
   Only this computer can reach it (bound to 127.0.0.1).
   ========================================================== */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const ROOT = __dirname;
const SAVE_DIR = path.join(ROOT, 'saves');
const SAVE_FILE = path.join(SAVE_DIR, 'accounts.json');
const PORT = parseInt(process.env.PORT, 10) || 8765;
const HOST = '127.0.0.1';
const MAX_BODY = 1024 * 1024;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8'
};
// never served over HTTP
const HIDDEN = /^\/(saves|server\.js|start\.(bat|command|sh))(\/|$)|\/\./i;

function readDb() {
  try {
    const d = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8'));
    if (d && typeof d.users === 'object') return d;
  } catch (e) { /* missing or unreadable: start empty */ }
  return { users: {} };
}

function writeDb(db) {
  fs.mkdirSync(SAVE_DIR, { recursive: true });
  const tmp = SAVE_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  if (fs.existsSync(SAVE_FILE)) fs.copyFileSync(SAVE_FILE, SAVE_FILE + '.bak');   // one-step undo
  fs.renameSync(tmp, SAVE_FILE);
}

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

// only accept requests that really come from this server's own page
function sameOrigin(req) {
  const host = (req.headers.host || '').toLowerCase();
  if (host !== 'localhost:' + PORT && host !== '127.0.0.1:' + PORT) return false;
  const origin = req.headers.origin;
  if (origin && origin.toLowerCase() !== 'http://' + host) return false;
  return true;
}

function validUser(key, u) {
  return /^[a-z0-9_]{3,16}$/.test(key) && u && typeof u === 'object' &&
    typeof u.name === 'string' && u.name.toLowerCase() === key &&
    typeof u.salt === 'string' && typeof u.hash === 'string' && typeof u.algo === 'string' &&
    u.data && typeof u.data === 'object' && typeof u.data.rank === 'number';
}

const server = http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch (e) { return send(res, 400, { error: 'bad url' }); }

  if (url.startsWith('/api/')) {
    if (!sameOrigin(req)) return send(res, 403, { error: 'forbidden' });
    if (req.method === 'GET' && url === '/api/accounts') return send(res, 200, readDb());
    const m = /^\/api\/user\/([a-z0-9_]{3,16})$/.exec(url);
    if (req.method === 'PUT' && m) {
      let size = 0; const chunks = [];
      req.on('data', c => { size += c.length; if (size > MAX_BODY) { req.destroy(); } else chunks.push(c); });
      req.on('end', () => {
        try {
          const u = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          if (!validUser(m[1], u)) return send(res, 400, { error: 'invalid account data' });
          const db = readDb(); db.users[m[1]] = u; writeDb(db);
          send(res, 200, { ok: true });
        } catch (e) { send(res, 500, { error: 'could not save' }); }
      });
      return;
    }
    return send(res, 404, { error: 'not found' });
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', 'text/plain');
  if (url === '/') url = '/index.html';
  if (HIDDEN.test(url)) return send(res, 404, 'Not found', 'text/plain');
  const file = path.normalize(path.join(ROOT, url));
  if (!file.startsWith(ROOT + path.sep)) return send(res, 403, 'Forbidden', 'text/plain');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Not found', 'text/plain');
    send(res, 200, data, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
  });
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error('\nPort ' + PORT + ' is already in use. Jade Valley may already be running:\n  http://localhost:' + PORT + '\nOr start on another port:  PORT=9000 node server.js\n');
  else console.error(e);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const url = 'http://localhost:' + PORT;
  console.log('\n  Jade Valley is running at ' + url);
  console.log('  Saves are stored in: ' + SAVE_FILE);
  console.log('  Keep this window open while you play. Press Ctrl+C to stop.\n');
  if (process.env.OPEN !== '0') {
    const cmd = process.platform === 'win32' ? 'start "" "' + url + '"' : process.platform === 'darwin' ? 'open "' + url + '"' : 'xdg-open "' + url + '"';
    exec(cmd, () => { /* if it fails, just open the link yourself */ });
  }
});
