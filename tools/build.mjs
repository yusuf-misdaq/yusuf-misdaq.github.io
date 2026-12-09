// runs on GitHub at every publish (see .github/workflows/deploy.yml):
// turns each work in content/works/*.md (written by the editor) into content/works/<slug>.json for its project page,
// and gathers all of them into content/works.json for the selected works page.
// it never stops the site from publishing: a missing folder or a broken file is reported and skipped.
import fs from 'node:fs';
import yaml from 'js-yaml';

const dir = 'content/works';
const slugify = (t) => String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'untitled';
const tile = (slug, d) => ({ slug, title: d.title, form: d.form || 'music', year: d.year != null ? String(d.year) : '', details: d.details || '', line: d.line || '', cover: d.cover || '', tags: Array.isArray(d.tags) ? d.tags : [] });

// works saved in the older single list (content/works.json) are kept, so nothing added there is lost
let older = [];
try {
  const j = JSON.parse(fs.readFileSync('content/works.json', 'utf8'));
  older = (Array.isArray(j) ? j : j.items || []).filter((w) => w && w.title && !w.hidden);
} catch (e) {}

const items = [];
const seen = new Set();
const key = (t) => String(t).toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ''); // 'SHEDARK/MIROSA' and 'SHEDARK / MIROSA' are the same work
if (fs.existsSync(dir)) {
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const raw = fs.readFileSync(dir + '/' + f, 'utf8');
    const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    let data = {};
    try { data = (m ? yaml.load(m[1]) : {}) || {}; } catch (e) { console.error('skipped ' + f + ': ' + e.message); continue; }
    const slug = f.replace(/\.md$/, '');
    data.slug = slug;
    if (data.year != null) data.year = String(data.year);
    fs.writeFileSync(dir + '/' + slug + '.json', JSON.stringify(data));
    if (data.title) seen.add(key(data.title));
    seen.add('slug:' + slug); // a renamed work keeps its file name, so its old title never comes back from the older list
    if (!data.hidden && data.title) items.push(tile(slug, data));
  }
} else {
  console.log('no content/works folder yet: using the older works list');
  fs.mkdirSync(dir, { recursive: true });
}
for (const w of older) {
  if (seen.has(key(w.title)) || (w.slug && seen.has('slug:' + w.slug))) continue;
  const slug = w.slug || slugify(w.title);
  if (!fs.existsSync(dir + '/' + slug + '.json')) fs.writeFileSync(dir + '/' + slug + '.json', JSON.stringify(Object.assign({}, w, { slug, blocks: w.blocks || [] })));
  items.push(tile(slug, w));
  seen.add(key(w.title));
}
fs.writeFileSync('content/works.json', JSON.stringify({ items }, null, 2) + '\n');
console.log('prepared ' + items.length + ' works');

// ---- yushall: stills and sounds sent from the phone ----
// the iPhone Shortcut drops files into media/yushall named by the moment they were sent:
//   20261209-122100.jpg  (a still)    20261209-122100.txt  (its caption, optional)    20261209-122400.m4a  (a sound)
// a sound sent within 20 minutes of a still joins that still; a sound on its own becomes a sound-only post.
{
  const ydir = 'media/yushall';
  const stamp = (n) => { const m = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/.exec(n); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null; };
  const posts = [];
  if (fs.existsSync(ydir)) {
    const names = fs.readdirSync(ydir).filter((n) => !n.startsWith('.')).sort();
    const stem = (n) => n.replace(/\.[^.]+$/, '');
    const caption = (s) => { const f = ydir + '/' + s + '.txt'; return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim() : ''; };
    for (const n of names) if (/\.(jpe?g|png|webp)$/i.test(n) && stamp(n) != null) posts.push({ id: stem(n), t: stamp(n), img: ydir + '/' + n, caption: caption(stem(n)), audio: '' });
    const sounds = names.filter((n) => /\.(m4a|mp3|aac|wav|ogg)$/i.test(n) && stamp(n) != null);
    for (const n of sounds) {
      const t = stamp(n);
      let best = null;
      for (const p of posts) { const d = Math.abs(p.t - t); if (!p.audio && d <= 20 * 60000 && (!best || d < Math.abs(best.t - t))) best = p; }
      if (best) { best.audio = ydir + '/' + n; if (!best.caption) best.caption = caption(stem(n)); }
      else posts.push({ id: stem(n), t, img: '', caption: caption(stem(n)), audio: ydir + '/' + n });
    }
  }
  posts.sort((a, b) => b.t - a.t);
  fs.writeFileSync('content/yushall.json', JSON.stringify({ items: posts }, null, 2) + '\n');
  console.log('prepared ' + posts.length + ' yushall posts');
}
