#!/usr/bin/env node
// Agent progress reporter for the live control panel.
// Usage: node agents/report.cjs <agent-id> <status: queued|working|done|error> <pct> "<step>" ["log message"]
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const [id, status, pctRaw, step, message] = process.argv.slice(2);
if (!id || !status) {
  console.error('usage: node agents/report.cjs <id> <status> <pct> <step> [message]');
  process.exit(1);
}
const statusDir = path.join(dir, 'status');
const logDir = path.join(dir, 'logs');
fs.mkdirSync(statusDir, { recursive: true });
fs.mkdirSync(logDir, { recursive: true });
const file = path.join(statusDir, id + '.json');
let cur = {};
try { cur = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { cur = {}; }
const now = new Date();
const pct = Math.max(0, Math.min(100, Number(pctRaw) || 0));
const entry = Object.assign({}, cur, {
  id,
  status,
  pct,
  step: step || cur.step || '',
  updated: now.getTime(),
  updatedAt: now.toISOString(),
});
if (status === 'working' && !cur.startedAt) entry.startedAt = now.toISOString();
if (status === 'done' || status === 'error') entry.finishedAt = now.toISOString();
fs.writeFileSync(file, JSON.stringify(entry, null, 2) + '\n');
const note = (message || '').trim();
const line = '[' + now.toTimeString().slice(0, 8) + '] ' + status.toUpperCase() + ' ' + pct + '% · ' + (step || '') + (note ? ' — ' + note : '');
fs.appendFileSync(path.join(logDir, id + '.log'), line + '\n');
console.log(line);
