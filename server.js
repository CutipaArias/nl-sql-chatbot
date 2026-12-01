import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createDb, classify, run } from './db.js';
import { toSql } from './llm.js';

const db = createDb();

const json = (res, code, body) => {
  res.writeHead(code, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
};

const readBody = (req) => new Promise((ok, bad) => {
  let d = '';
  req.on('data', (c) => { d += c; if (d.length > 1e5) req.destroy(); });
  req.on('end', () => { try { ok(JSON.parse(d || '{}')); } catch (e) { bad(e); } });
});

export const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/health') return json(res, 200, { ok: true });
    if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(await readFile(new URL('./public/index.html', import.meta.url)));
    }
    if (req.method === 'POST' && req.url === '/api/ask') {
      const { question, history } = await readBody(req);
      if (!question) return json(res, 400, { error: 'Falta la pregunta' });
      const raw = await toSql(question, history);
      if (raw.trim().toUpperCase() === 'IMPOSIBLE') {
        return json(res, 200, { sql: null, message: 'No puedo resolver eso con esta base de datos.' });
      }
      const q = classify(raw);
      // Escrituras: se devuelve el SQL y se espera confirmación del usuario.
      if (q.write) return json(res, 200, { sql: q.sql, needsConfirm: true });
      return json(res, 200, { sql: q.sql, ...run(db, q) });
    }
    if (req.method === 'POST' && req.url === '/api/confirm') {
      const { sql } = await readBody(req);
      const q = classify(sql);
      return json(res, 200, { sql: q.sql, ...run(db, q) });
    }
    json(res, 404, { error: 'No encontrado' });
  } catch (e) {
    json(res, 500, { error: e.message });
  }
});
