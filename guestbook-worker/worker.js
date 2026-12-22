// the guestbook's server. it keeps the pages in a Cloudflare D1 database and answers the site:
//   GET    /entries          every visible page, newest first
//   POST   /entries          write a page: { name, place, message } -> { entry, token }
//   PATCH  /entries/:id      change your page while the ink is wet: { token, name, place, message }
//   DELETE /entries/:id      tear your page out while the ink is wet: { token }
// the token is only given to the person who wrote the page (their browser keeps it); only its hash is stored.

const ORIGINS = ['https://yusufmisdaq.com', 'https://www.yusufmisdaq.com', 'https://yusuf-misdaq.github.io', 'http://localhost:8765'];
const WET = 5 * 60 * 1000; // how long a page can be changed or torn out after it is written
const LIMITS = { name: 60, place: 60, message: 1500 };
const PER_HOUR = 4; // pages one visitor can write in an hour
const PER_DAY = 150; // pages the whole book takes in a day (a guard against floods)

const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const clean = (v, n) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
const pub = (r) => ({ id: r.id, name: r.name, place: r.place, message: r.message, created: r.created, edited: r.edited || null });

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
const json = (req, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });

async function body(req) { try { return await req.json(); } catch { return {}; } }

async function owned(env, id, token) {
  const row = await env.DB.prepare('SELECT * FROM entries WHERE id = ? AND hidden = 0').bind(id).first();
  if (!row) return { err: 'not found', status: 404 };
  if (!token || (await sha(String(token))) !== row.token_hash) return { err: 'not yours', status: 403 };
  if (Date.now() - row.created > WET) return { err: 'the ink has dried', status: 409 };
  return { row };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    const o = req.headers.get('Origin');
    if (req.method !== 'GET' && o && !ORIGINS.includes(o)) return json(req, { error: 'not from the site' }, 403);

    const m = url.pathname.match(/^\/entries(?:\/(\d+))?\/?$/);
    if (!m) return json(req, { ok: true, book: 'yusuf misdaq · guestbook' });
    const id = m[1] ? +m[1] : null;

    if (req.method === 'GET' && !id) {
      const { results } = await env.DB.prepare('SELECT id, name, place, message, created, edited FROM entries WHERE hidden = 0 ORDER BY created DESC LIMIT 2000').all();
      return new Response(JSON.stringify({ entries: results.map(pub) }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(req) } });
    }

    if (req.method === 'POST' && !id) {
      const b = await body(req);
      if (b.website) return json(req, { entry: { id: 0, name: '', place: '', message: '', created: Date.now() }, token: '' }); // a bot filled the hidden field
      const name = clean(b.name, LIMITS.name), place = clean(b.place, LIMITS.place).replace(/\n/g, ' '), message = clean(b.message, LIMITS.message);
      if (!name || !message) return json(req, { error: 'a name and a few words, please' }, 400);
      const now = Date.now();
      const ip = await sha((req.headers.get('CF-Connecting-IP') || '') + '·' + new Date().toISOString().slice(0, 10));
      const mine = await env.DB.prepare('SELECT COUNT(*) AS n FROM entries WHERE ip_hash = ? AND created > ?').bind(ip, now - 3600e3).first();
      if (mine && mine.n >= PER_HOUR) return json(req, { error: 'the book needs a rest; come back in a little while' }, 429);
      const all = await env.DB.prepare('SELECT COUNT(*) AS n FROM entries WHERE created > ?').bind(now - 86400e3).first();
      if (all && all.n >= PER_DAY) return json(req, { error: 'the book is full for today; come back tomorrow' }, 429);
      const token = crypto.randomUUID() + crypto.randomUUID();
      const r = await env.DB.prepare('INSERT INTO entries (name, place, message, created, token_hash, ip_hash) VALUES (?, ?, ?, ?, ?, ?) RETURNING *').bind(name, place, message, now, await sha(token), ip).first();
      return json(req, { entry: pub(r), token }, 201);
    }

    if (req.method === 'PATCH' && id) {
      const b = await body(req);
      const { row, err, status } = await owned(env, id, b.token);
      if (err) return json(req, { error: err }, status);
      const name = clean(b.name, LIMITS.name) || row.name, place = clean(b.place, LIMITS.place).replace(/\n/g, ' '), message = clean(b.message, LIMITS.message) || row.message;
      const r = await env.DB.prepare('UPDATE entries SET name = ?, place = ?, message = ?, edited = ? WHERE id = ? RETURNING *').bind(name, place, message, Date.now(), id).first();
      return json(req, { entry: pub(r) });
    }

    if (req.method === 'DELETE' && id) {
      const b = await body(req);
      const { err, status } = await owned(env, id, b.token);
      if (err) return json(req, { error: err }, status);
      await env.DB.prepare('DELETE FROM entries WHERE id = ?').bind(id).run();
      return json(req, { ok: true });
    }

    return json(req, { error: 'not here' }, 405);
  },
};
