// the guestbook invitation: a little old open book that drifts in on the left, halfway down the screen, once someone has
// shown real interest in a page. it never interrupts a first glance:
//   · it waits until they've read three quarters of the page (scrolled to 75% of its length), or, on short pages that
//     don't scroll, until they've stayed 40 seconds;
//   · once it appears it stays put for that page (no flickering in and out);
//   · after it has appeared, it rests for at least 2 minutes and 2 more pages before it can appear again, and appears
//     at most 3 times in one visit;
//   · the little × puts it away for the rest of the visit; anyone who has signed the guestbook never sees it again.
// add ?gbfloat to any address to see it straight away.

// the pages it can appear on (others can be added here)
const PAGES = ['contact.html', 'breath.html', 'bsides.html', 'work.html'];
const DEPTH = 0.75;
const DWELL = 40000;
const REST = 2 * 60 * 1000;
const REST_PAGES = 2;
const MAX = 3;
const S = 'ym-gbfloat'; // per visit: { n: times shown, at: last time, pages: pages since, off: dismissed }

const CSS = `
.gbf{position:fixed;z-index:58;left:16px;top:50%;width:112px;transform:translate(-24px,-50%);opacity:0;transition:opacity .8s ease,transform .8s cubic-bezier(.3,.7,.2,1);text-decoration:none;-webkit-tap-highlight-color:transparent}
.gbf.in{opacity:1;transform:translate(0,-50%)}
.gbf img{display:block;width:100%;height:auto;transition:transform .35s ease,filter .35s ease}
.gbf:hover img,.gbf:focus-visible img{transform:rotate(-3deg) scale(1.06);filter:drop-shadow(0 0 10px rgba(214,178,94,.55))}
.gbf:focus-visible{outline:none}
.gbf-l{display:block;width:max-content;margin:4px auto 0;padding:3px 8px;border-radius:20px;background:rgba(244,235,214,.92);box-shadow:0 0 0 1px rgba(214,178,94,.7);font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:11px;letter-spacing:-0.05em;color:#1E2B55;text-transform:lowercase}
.gbf-x{position:absolute;top:-6px;right:-8px;width:22px;height:22px;border-radius:50%;border:0;padding:0;background:#1E2B55;color:#F4EBD6;font:600 13px/22px 'IBM Plex Mono',ui-monospace,monospace;text-align:center;cursor:pointer;opacity:0;transition:opacity .25s}
.gbf:hover .gbf-x,.gbf:focus-within .gbf-x{opacity:1}
@media (hover:none){.gbf-x{opacity:.85}}
@media (max-width:760px){.gbf{left:8px;width:76px}.gbf-l{font-size:10px;padding:2px 6px}}
@media print{.gbf{display:none}}
`;

let el = null, timer = null, onScroll = null, style = null;

const visit = () => { try { return JSON.parse(sessionStorage.getItem(S) || '{}'); } catch { return {}; } };
const save = (v) => { try { sessionStorage.setItem(S, JSON.stringify(v)); } catch {} };
const signed = () => { try { return Object.keys(JSON.parse(localStorage.getItem('gb-keys') || '{}')).length > 0; } catch { return false; } };

function clear() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (onScroll) { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); onScroll = null; }
  if (el) { el.remove(); el = null; }
}

function appear() {
  if (el) return;
  clear();
  if (!style) { style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style); }
  const v = visit();
  save({ ...v, n: (v.n || 0) + 1, at: Date.now(), pages: 0 });
  el = document.createElement('a');
  el.className = 'gbf';
  el.href = 'guestbook.html';
  el.setAttribute('aria-label', 'sign the guestbook');
  el.innerHTML = '<img src="media/images/guestbook-float.webp" alt="" width="360" height="292" /><span class="gbf-l">sign the guestbook</span><button type="button" class="gbf-x" aria-label="not now">×</button>';
  el.querySelector('.gbf-x').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); save({ ...visit(), off: true }); el.classList.remove('in'); setTimeout(clear, 600); });
  document.body.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el && el.classList.add('in')));
}

// called by the shell every time a page is shown
export function gbFloatPage() {
  clear();
  const file = location.pathname.split('/').pop() || 'index.html';
  const v = visit();
  if (file !== 'guestbook.html') save({ ...v, pages: (v.pages || 0) + 1 });
  const force = /[?&]gbfloat\b/.test(location.search);
  if (force) { timer = setTimeout(appear, 800); return; }
  if (!PAGES.includes(file) || signed() || v.off || (v.n || 0) >= MAX) return;
  if (v.at && (Date.now() - v.at < REST || (v.pages || 0) + 1 <= REST_PAGES)) return;
  // read three quarters of the page...
  onScroll = () => {
    const h = document.documentElement.scrollHeight;
    if (h <= innerHeight * 1.3) return;
    if ((scrollY + innerHeight) / h >= DEPTH) appear();
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  // ...or, on a page too short to scroll, stay a while
  timer = setTimeout(() => { if (document.documentElement.scrollHeight <= innerHeight * 1.3) appear(); }, DWELL);
}
