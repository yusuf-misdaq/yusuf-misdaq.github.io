// the eternal poetry card: now and then a small carpet-backed card waits in the corner.
// tap it and it turns over to show a prompt from one of yusuf's poems (one card per visit).
// cadence: about one page in four, at most once per visit, ~20s after the page opens.
// add ?deck to any address to see it straight away.
// words and the DECK link live in content/deck.json (pages cms: "eternal poetry deck").

const CHANCE = 0.25;
const WAIT = 20000;
const KEY = 'ym-deck-seen';

const CSS = `
.dk-veil{position:fixed;inset:0;z-index:59;background:rgba(22,24,29,.38);opacity:0;transition:opacity .45s;pointer-events:none}
.dk-veil.on{opacity:1;pointer-events:auto}
.dk{position:fixed;z-index:60;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));width:110px;aspect-ratio:5/7;perspective:1400px;cursor:pointer;
  opacity:0;transform:translate(0,0);transition:opacity .9s ease,width .6s cubic-bezier(.3,.7,.2,1),right .6s cubic-bezier(.3,.7,.2,1),bottom .6s cubic-bezier(.3,.7,.2,1),transform .6s cubic-bezier(.3,.7,.2,1);-webkit-tap-highlight-color:transparent;outline:none}
@media (min-width:761px){.dk{bottom:64px;right:22px;width:142px}}
.dk.in{opacity:1}
.dk.open{right:50%;bottom:50%;transform:translate(50%,50%);width:min(82vw,360px);cursor:default}
.dk.gone{opacity:0;transition:opacity .35s}
.dk-c{position:relative;width:100%;height:100%;transform-style:preserve-3d;-webkit-transform-style:preserve-3d;transition:transform .7s ease-in-out}
.dk-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:10px;overflow:hidden;box-shadow:0 10px 30px rgba(20,25,50,.35);box-sizing:border-box}
.dk-b{background:#7a2a22 url(media/images/deck-back.jpg) center/cover;border:5px solid #FBFAF7;display:flex;align-items:center;justify-content:center;container-type:inline-size}
.dk.open .dk-b{border-width:10px}
.dk-plate{background:#FBFAF7;color:#16181D;font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace;font-weight:600;font-size:9px;font-size:9.5cqw;letter-spacing:.45em;padding:.5em .55em .5em 1em;line-height:1;border-radius:2px}
.dk-f{transform:rotateY(180deg);background:#FBFAF7;color:#16181D;display:flex;flex-direction:column;padding:30px 30px 24px;cursor:default}
.dk-k{font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace;font-size:11px;letter-spacing:.18em;color:#5C6068;text-transform:uppercase;padding-right:28px}
.dk-k i{font-style:normal;font-size:8px;margin:0 .7em;position:relative;top:-1px}
.dk-q{margin:auto 0 0;font-family:Inter,system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-weight:400;font-size:22px;line-height:1.3;letter-spacing:-0.02em;white-space:pre-line;text-align:left}
.dk-q.m{font-size:19px}.dk-q.s{font-size:16.5px;line-height:1.35}
.dk-t{margin:16px 0 auto;text-align:right;font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace;font-size:12px;line-height:1.5;color:#4A4E56;letter-spacing:-0.02em}
.dk-m{align-self:center;flex:0 0 auto;border:1px solid #16181D;border-radius:999px;padding:5px 12px 5px 15px;font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace;font-size:10px;letter-spacing:.4em;text-transform:uppercase;color:#16181D;text-decoration:none;line-height:1.4}
.dk-m:hover,.dk-m:focus-visible{background:#16181D;color:#FBFAF7;outline:none}
.dk-x{position:absolute;top:14px;right:14px;width:30px;height:30px;border:0;background:none;padding:0;font:16px 'IBM Plex Mono',ui-monospace,monospace;color:#5C6068;cursor:pointer;line-height:30px;text-align:center}
.dk-x:hover,.dk-x:focus-visible{color:#16181D;outline:none}
@media (prefers-reduced-motion:reduce){.dk,.dk-c{transition-duration:.01s !important}}
`;

let data = null, el = null, veil = null, timer = null;
let angle = 0, facing = false, busy = false, last = -1;

async function words() {
  if (!data) data = fetch('content/deck.json', { cache: 'no-cache' }).then((r) => r.json()).catch(() => null);
  return data;
}

function seen() { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
function markSeen() { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }
const slow = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

function pick(d) {
  const list = (d.prompts || []).filter((p) => p && p.prompt);
  if (!list.length) return;
  let i;
  do { i = Math.floor(Math.random() * list.length); } while (i === last && list.length > 1);
  last = i;
  const q = el.querySelector('.dk-q');
  const t = list[i].prompt.trim();
  q.textContent = t;
  q.className = 'dk-q' + (t.length > 150 ? ' s' : t.length > 95 ? ' m' : '');
  el.querySelector('.dk-t').textContent = list[i].poem ? '— ' + list[i].poem : '';
}

function spin(deg, ms) {
  const c = el.querySelector('.dk-c');
  c.style.transitionDuration = (slow() ? 1 : ms) + 'ms';
  angle += deg;
  c.style.transform = 'rotateY(' + angle + 'deg)';
}

function close() {
  if (!el) return;
  const e = el, v = veil;
  el = null; veil = null;
  e.classList.add('gone');
  if (v) v.classList.remove('on');
  document.removeEventListener('keydown', onKey);
  setTimeout(() => { e.remove(); if (v) v.remove(); }, 500);
}

function onKey(e) { if (e.key === 'Escape') close(); }

async function draw() {
  if (busy || !el) return;
  const d = await words();
  if (!d || !el) return;
  if (facing) return; // one card per visit: once turned over it stays put
  busy = true;
  el.classList.add('open');
  veil.classList.add('on');
  el.setAttribute('aria-label', 'eternal poetry prompt');
  el.removeAttribute('tabindex');
  pick(d);
  spin(180, 700);
  facing = true;
  setTimeout(() => { busy = false; }, 720);
}

async function appear() {
  timer = null;
  const d = await words();
  if (!d || !d.prompts || !d.prompts.length || el) return;
  markSeen();
  if (!document.getElementById('dk-css')) {
    const s = document.createElement('style'); s.id = 'dk-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  angle = 0; facing = false; busy = false;
  veil = document.createElement('div');
  veil.className = 'dk-veil';
  veil.addEventListener('click', close);
  el = document.createElement('div');
  el.className = 'dk';
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.setAttribute('aria-label', 'draw a card');
  el.innerHTML = '<div class="dk-c"><div class="dk-face dk-b"><span class="dk-plate">DECK</span></div>'
    + '<div class="dk-face dk-f" aria-live="polite"><button class="dk-x" type="button" aria-label="put the card away">✕</button>'
    + '<div class="dk-k">prompt<i>◆</i>eternal poetry</div><div class="dk-q"></div><div class="dk-t"></div>'
    + '<a class="dk-m" target="_blank" rel="noopener">deck</a></div></div>';
  const a = el.querySelector('.dk-m');
  if (d.link) a.href = d.link; else a.removeAttribute('href');
  a.addEventListener('click', (e) => { e.stopPropagation(); if (!d.link) e.preventDefault(); });
  el.querySelector('.dk-x').addEventListener('click', (e) => { e.stopPropagation(); close(); });
  el.addEventListener('click', draw);
  el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); draw(); } });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(veil);
  document.body.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el && el.classList.add('in')));
}

// called by the shell every time a page is shown
export function deckPage() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (el) close();
  const force = /[?&]deck\b/.test(location.search);
  if (!force && (seen() || Math.random() >= CHANCE)) return;
  timer = setTimeout(appear, force ? 1200 : WAIT);
}

// the small card in the footer brings the deck out on purpose, whatever the odds: it appears and turns over at once
export async function deckSummon() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (el && facing) return;
  if (!el) { await appear(); if (!el) return; await new Promise((r) => setTimeout(r, 450)); }
  draw();
}
