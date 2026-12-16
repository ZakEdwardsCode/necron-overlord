// Live agent control panel server. No dependencies.
// Serves the dashboard page and /api/state (reads real files + agent reports).
const http = require('http');
const fs = require('fs');
const path = require('path');

const AG = __dirname;
const ROOT = path.resolve(AG, '..');
const PORT = Number(process.env.PANEL_PORT || 3000);

function readManifest() {
  try { return JSON.parse(fs.readFileSync(path.join(AG, 'manifest.json'), 'utf8')); }
  catch (err) { return { agents: [], gameUrl: '' }; }
}

function fileInfo(rel) {
  const p = path.join(ROOT, rel);
  try {
    const st = fs.statSync(p);
    let lines = 0;
    try { lines = fs.readFileSync(p, 'utf8').split('\n').length; } catch (err) { /* ignore */ }
    return { path: rel, exists: true, bytes: st.size, lines, mtime: st.mtimeMs, modifiedAgo: Math.max(0, Math.round((Date.now() - st.mtimeMs) / 1000)) };
  } catch (err) {
    return { path: rel, exists: false };
  }
}

function readTail(rel, n) {
  try {
    const txt = fs.readFileSync(path.join(AG, rel), 'utf8').trim();
    if (!txt) return [];
    return txt.split('\n').slice(-n);
  } catch (err) { return []; }
}

function buildState() {
  const m = readManifest();
  const now = Date.now();
  const agents = [];
  const feed = [];
  let startedAt = now;
  try { startedAt = fs.statSync(path.join(AG, 'manifest.json')).mtimeMs; } catch (err) { /* ignore */ }
  for (const a of (m.agents || [])) {
    let st = {};
    try { st = JSON.parse(fs.readFileSync(path.join(AG, 'status', a.id + '.json'), 'utf8')); } catch (err) { st = {}; }
    if (!st.status) {
      st = { status: a.id === 'main' ? 'working' : 'queued', pct: 0, step: a.id === 'main' ? 'Starting up' : 'Waiting for agent to start', updated: 0 };
    }
    const files = (a.files || []).map(fileInfo);
    const log = readTail(path.join('logs', a.id + '.log'), 80);
    for (const line of log.slice(-6)) {
      const match = line.match(/^\[([^\]]*)\]\s*(.*)$/);
      feed.push({ id: a.id, name: a.name, t: match ? match[1] : '', text: match ? match[2] : line });
    }
    const ageSec = st.updated ? Math.max(0, Math.round((now - st.updated) / 1000)) : null;
    agents.push(Object.assign({}, a, { status: st, files, log, ageSec }));
  }
  feed.sort((x, y) => (y.t || '').localeCompare(x.t || ''));
  return { now, startedAt, title: m.title || 'BUILD COMMAND', gameUrl: m.gameUrl || '', agents, feed: feed.slice(0, 36) };
}

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/api/state') {
    const body = JSON.stringify(buildState());
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
    return;
  }
  if (url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
    return;
  }
  if (url === '/' || url === '/index.html') {
    try {
      const html = fs.readFileSync(path.join(AG, 'panel.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('panel.html missing');
    }
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('[panel] listening on http://0.0.0.0:' + PORT + ' at ' + new Date().toISOString());
});
