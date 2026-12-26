// the taweez orb: very rarely, yusuf's old taweez appears as a small paper orb at the top centre of the screen. it fades
// in over seven seconds to three-quarters strength and hovers there gently; touching or pointing at it brings it to
// full strength, and it leads to the lineage page. it has no close button, and it goes when the visitor changes page.
// the rarest of the site's visitors, in order: the b-side playa is always there; the poetry card turns up on about one
// page in four; the guestbook book only after someone has read deeply; and this, rarest of all:
//   · never on the first two pages of a visit, and never on the lineage page itself;
//   · then a 1 in 15 chance on each page, waiting 12 seconds before it starts to appear;
//   · at most once in a visit, and at most once in three days on the same device.
// add ?orb to any address to see it straight away.

const CHANCE = 1 / 15;
const WAIT = 12000;
const MIN_PAGES = 3;
const GAP = 3 * 24 * 60 * 60 * 1000;
const S = 'ym-orb'; // per visit: { pages, shown }
const L = 'ym-orb-last'; // per device: when it last appeared

const CSS = `
.orb{position:fixed;z-index:57;top:16px;left:50%;width:148px;height:148px;margin-left:-74px;border-radius:50%;opacity:.06;transition:opacity 7s ease;-webkit-tap-highlight-color:transparent;text-decoration:none}
.orb.in{opacity:.75}
.orb:hover,.orb:focus-visible,.orb:active{opacity:1;transition:opacity .35s ease;outline:none}
.orb-b{display:block;width:100%;height:100%;animation:orb-hover 6.5s ease-in-out infinite}
.orb img{display:block;width:100%;height:100%;filter:drop-shadow(0 6px 12px rgba(60,40,10,.28))}
@keyframes orb-hover{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-7px) rotate(1deg)}}
@media (max-width:760px){.orb{width:112px;height:112px;margin-left:-56px;top:12px}}
@media (prefers-reduced-motion:reduce){.orb-b{animation:none}}
@media print{.orb{display:none}}
`;

let el = null, timer = null, style = null;
const visit = () => { try { return JSON.parse(sessionStorage.getItem(S) || '{}'); } catch { return {}; } };
const save = (v) => { try { sessionStorage.setItem(S, JSON.stringify(v)); } catch {} };
const last = () => { try { return +localStorage.getItem(L) || 0; } catch { return 0; } };

function clear() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (el) { el.remove(); el = null; }
}

function appear() {
  if (el) return;
  if (!style) { style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style); }
  save({ ...visit(), shown: true });
  try { localStorage.setItem(L, String(Date.now())); } catch {}
  el = document.createElement('a');
  el.className = 'orb';
  el.href = 'lineage.html';
  el.setAttribute('aria-label', 'lineage');
  el.innerHTML = '<span class="orb-b"><img src="media/images/lineage-orb.webp" alt="" width="360" height="360" /></span>';
  document.body.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el && el.classList.add('in')));
}

// called by the shell every time a page is shown
export function orbPage() {
  clear();
  const file = location.pathname.split('/').pop() || 'index.html';
  const v = visit();
  const pages = (v.pages || 0) + 1;
  save({ ...v, pages });
  if (/[?&]orb\b/.test(location.search)) { timer = setTimeout(appear, 600); return; }
  if (file === 'lineage.html' || v.shown || pages < MIN_PAGES) return;
  if (Date.now() - last() < GAP) return;
  if (Math.random() >= CHANCE) return;
  timer = setTimeout(appear, WAIT);
}
