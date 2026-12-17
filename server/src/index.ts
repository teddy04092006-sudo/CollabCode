import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { WebSocketServer } from 'ws';
import * as Y from 'yjs';
const { setupWSConnection, setPersistence, docs } = require('y-websocket/bin/utils');

const DIR = path.resolve(__dirname, '../data');
fs.mkdirSync(DIR, { recursive: true });
const ID = /^[a-z0-9-]{1,40}$/;
const file = (id: string) => path.join(DIR, `${id}.json`);
const SAMPLES: Record<string, string> = {
  'algo-101': `// Tìm kiếm nhị phân\nfunction search(a, x) {\n  let l = 0, r = a.length - 1;\n  while (l <= r) {\n    const m = (l + r) >> 1;\n    if (a[m] === x) return m;\n    a[m] < x ? (l = m + 1) : (r = m - 1);\n  }\n  return -1;\n}\nconsole.log(search([1, 3, 5, 7, 9], 7));\n`,
  'binary-tree': `// Duyệt cây theo thứ tự giữa\nconst tree = { v: 2, l: { v: 1 }, r: { v: 3 } };\nconst walk = (n) => n && (walk(n.l), console.log(n.v), walk(n.r));\nwalk(tree);\n`,
};
const save = (id: string, doc: Y.Doc) =>
  fs.writeFileSync(file(id), JSON.stringify({ state: Buffer.from(Y.encodeStateAsUpdate(doc)).toString('base64') }));

setPersistence({
  bindState(id: string, doc: Y.Doc) {
    if (fs.existsSync(file(id))) {
      try { Y.applyUpdate(doc, Buffer.from(JSON.parse(fs.readFileSync(file(id), 'utf8')).state, 'base64')); }
      catch (e) { console.error('Snapshot lỗi', id, e); }
    } else if (SAMPLES[id]) doc.getText('code').insert(0, SAMPLES[id]);
    let timer: NodeJS.Timeout | undefined;
    doc.on('update', () => { clearTimeout(timer); timer = setTimeout(() => save(id, doc), 800); });
  },
  async writeState(id: string, doc: Y.Doc) { save(id, doc); },
});

const known = new Set([...Object.keys(SAMPLES), ...fs.readdirSync(DIR).map((f) => f.replace('.json', ''))]);
const app = express();
app.use(express.json({ limit: '10kb' }));
app.get('/api/rooms', (_req, res) => {
  docs.forEach((_d: unknown, id: string) => known.add(id));
  res.json([...known].map((id) => ({ id, online: docs.get(id)?.conns.size ?? 0 })));
});
app.post('/api/rooms', (req, res) => {
  const id = String(req.body?.id || Math.random().toString(36).slice(2, 8));
  if (!ID.test(id)) return res.status(400).json({ error: 'Mã phòng: a-z, 0-9, dấu -' });
  known.add(id);
  res.status(201).json({ id });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, socket, head) => {
  const id = (req.url ?? '').split('?')[0].slice(1);
  if (!ID.test(id)) return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => setupWSConnection(ws, req, { docName: id }));
});
server.listen(4000, () => console.log('Server: http://localhost:4000'));
