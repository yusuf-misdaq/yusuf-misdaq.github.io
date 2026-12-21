// generated from the design canvas board; edit content in /content, not here.
import { html, render, Component as PreactComponent } from './vendor/preact-htm.js';
import { loadContent, pageProps } from './site.js';
import { BreathBox } from './breathbox.js';

class DCLogic extends PreactComponent {
  constructor(p) { super(p); this.state = {}; }
  render() { const v = Object.assign({ SITE: window.CONTENT, FOOT: window.FOOT_LINKS || {} }, this.renderVals()); return (this.props.part === 'strip' ? tplStrip : tpl)(v); }
}

function tpl(v) {
  return html`
<div style="--ink: #1E2B55; background: #F4EBD6; min-height: 100vh; display: flex; flex-direction: column; box-sizing: border-box; padding: 0 32px 28px">
<header class="hdr" style="max-width: 1216px; width: 100%; margin: 0 auto; box-sizing: border-box">
<a href="index.html" class="namebox inter" aria-label="yusuf misdaq, home">yusuf<br />misdaq</a>
<nav class="menu" aria-label="main" onMouseEnter=${v.holdOn} onMouseLeave=${v.holdOff}>
${(v.menu || []).map((m) => html`
<a href=${m.href} class="mi" aria-current=${m.current} aria-label=${m.aria}><span class="mbox"><span class="fx" aria-hidden="true">${(m.fk || []).map((f) => html`<i class="fk" style="left: ${f.x}%; top: ${f.y}%; width: ${f.w}px; height: ${f.h}px; transform: translate(-50%, -50%) rotate(${f.r}deg); opacity: ${f.o}; background: ${f.c}; border-radius: ${f.br}; filter: blur(${f.b}px)"></i>`)}</span><span class="poe ${m.sw}">${m.name}</span><span class="real" aria-hidden="true">${m.gen}</span></span><span class="gen" aria-hidden="true">${m.gen}</span></a>
`)}
<${BreathBox} />
</nav>
</header>
<main style="flex: 1 1 auto; display: flex; flex-direction: column; align-items: center; padding: 110px 0 120px">
<p class="msg">there are currently limitless opportunities.</p>
<h2 class="oph">future opportunities</h2>
<div class="ops">
${(v.ops || []).map((o) => html`
<div class="opw">
<article class=${'op lapis' + (v.pick === o.t ? ' on' : '') + (o.n ? ' has-n' : '')} style="--r: ${o.rot}deg" role="button" tabindex="0" aria-pressed=${v.pick === o.t ? 'true' : 'false'} onClick=${() => v.choose(o.t)} onKeyDown=${(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); v.choose(o.t); } }}>
<span class="fx" aria-hidden="true">${(o.fk || []).map((f) => html`<i class="fk" style="left: ${f.x}%; top: ${f.y}%; width: ${f.w}px; height: ${f.h}px; transform: translate(-50%, -50%) rotate(${f.r}deg); opacity: ${f.o}; background: ${f.c}; border-radius: ${f.br}; filter: blur(${f.b}px)"></i>`)}</span>
<div class="above">
<h3 class="opt">${o.t}</h3>
<p class="opm">${o.where}</p>
<p class="opd">${o.d}</p>
<p class="opm">payment: ${o.pay}</p>
</div>
${o.n ? html`<span class="op-n" title=${o.n + (o.n === 1 ? ' person has' : ' people have') + ' applied'} aria-label=${o.n + (o.n === 1 ? ' person has' : ' people have') + ' applied'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18L18 6M8.5 6H18v9.5" /></svg><b>${o.n}</b></span>` : null}
</article>
${v.pick === o.t ? html`<a class="op-take" href=${'contact.html?opp=' + encodeURIComponent(o.t)}>take opportunity?</a>` : null}
</div>
`)}
</div>
${v.grantsNote ? html`<p class="gr-note">${v.grantsNote.split(/(\S*[\u0600-\u06FF][\u0600-\u06FF\s.،]*)/).map((t, i) => i % 2 ? html`<span lang="fa" dir="rtl">${t.trim()}</span> ` : t.replace(/(\w)-(?=\w)/g, '$1\u2011'))}</p>` : null}
${v.grants ? html`<section class="gr" aria-labelledby="gr-h">
<h2 class="oph gr-h" id="gr-h">grants</h2>
${v.grants.intro ? html`<p class="gr-intro">${v.grants.intro}</p>` : null}
${v.grants.sections.map((sec) => html`<div class="gr-sec">
<h3 class="gr-st">${sec.name}</h3>
<ul class="gr-list">${sec.items.map((g) => html`<li><a class="gr-card" href=${g.link} target="_blank" rel="noopener">
<span class="gr-t">${g.title}</span>
<span class="gr-by">${g.by}</span>
${g.amount ? html`<span class="gr-a">${g.amount}</span>` : null}
${g.who ? html`<span class="gr-who">${g.who}</span>` : null}
<span class="gr-d">${g.when}</span>
</a></li>`)}</ul>
</div>`)}
<p class="gr-more">find more: ${v.grants.more.map((m, i) => html`${i ? ' · ' : ''}<a href=${m.url} target="_blank" rel="noopener">${m.label}</a>`)}</p>
</section>` : null}
</main>
</div>
`;
}
function tplStrip(v) {
  return null;
}
class Component extends DCLogic {
  rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  flecks(seed, density) {
    const rnd = this.rng(seed);
    const R = (a, b) => a + rnd() * (b - a);
    const g = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    const gold = ['#D6B25E', '#E3C47E', '#C9A04F', '#B8913F', '#EED39A'];
    const p = () => Math.round(R(30, 70)) + '%';
    const odd = () => p() + ' ' + p() + ' ' + p() + ' ' + p() + ' / ' + p() + ' ' + p() + ' ' + p() + ' ' + p();
    const out = [];
    const add = (x, y, w, h, r, o, br, b) => {
      if (x < 0 || x > 100 || y < 0 || y > 100) return;
      out.push({ x: x.toFixed(2), y: y.toFixed(2), w: w.toFixed(1), h: h.toFixed(1), r: Math.round(r), o: o.toFixed(2), br: br, b: b.toFixed(2), c: gold[Math.floor(rnd() * gold.length)] });
    };
    const fleck = (x, y, vein) => {
      const t = rnd();
      const blur = rnd() < 0.4 ? R(0.2, 0.7) : 0;
      if (t < 0.45) { const s = R(1, 2.4); add(x, y, s, s, 0, R(0.55, 1), '50%', blur); }
      else if (t < 0.72) add(x, y, R(2.2, 5), R(1.1, 2.6), R(0, 180), R(0.55, 1), odd(), blur);
      else if (t < 0.9) add(x, y, R(5, 16), R(0.8, 1.5), vein + R(-18, 18), R(0.5, 0.95), '45%', blur);
      else add(x, y, R(3.5, 7), R(2.5, 5.5), R(0, 180), R(0.7, 1), odd(), blur);
    };
    const k = Math.max(1, Math.round(R(2, 4.5) * density));
    for (let c = 0; c < k; c++) {
      const cx = R(4, 96), cy = R(6, 94), sx = R(3, 13), sy = R(4, 16), vein = R(0, 180);
      const n = Math.round(R(4, 11) * density);
      for (let i = 0; i < n; i++) fleck(cx + g() * sx, cy + g() * sy, vein);
      const m = Math.round(R(6, 16) * density);
      for (let i = 0; i < m; i++) add(cx + g() * sx * 1.8, cy + g() * sy * 1.8, 1, 1, 0, R(0.2, 0.45), '50%', 0);
    }
    const loners = Math.round(R(1, 5) * density);
    for (let i = 0; i < loners; i++) fleck(R(0, 100), R(0, 100), R(0, 180));
    return out;
  }
  menuDefs() {
    return (CONTENT.settings && CONTENT.settings.menu || []).map((d) => ({ gen: d.label, names: d.names && d.names.length ? d.names : [d.label], href: d.link || '#', here: d.label === 'opportunities' }));
  }
  cropBg(w, tint) {
    const cx = Math.round(Math.random() * 100), cy = Math.round(Math.random() * 100);
    if (w.cov) return 'none';
    const deg = Math.round(Math.random() * 360);
    return 'radial-gradient(circle at ' + cx + '% ' + cy + '%, #E3C47E 0 9%, transparent 32%), conic-gradient(from ' + deg + 'deg at 38% 62%, ' + tint + ', #2E4A8C, #E9DDBE, #3E5560, ' + tint + ')';
  }
  componentDidMount() {
    let reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (reduce) return;
    this._t = setInterval(() => {
      if ((this.props.menuRotation ?? 'slowly') !== 'slowly' || this._hold || !this._mi) return;
      const d = this.menuDefs();
      const k = Math.floor(Math.random() * d.length);
      this._mi[k] = (this._mi[k] + 1) % d[k].names.length;
      this._mf[k] = 1 - this._mf[k];
      this.forceUpdate();
    }, 4200);
  }
  componentWillUnmount() {
    if (this._t) clearInterval(this._t);
  }
  grantVals() {
    // grants list: grouped into sections, anything past its deadline hides itself
    // the list file is stored as { items: [...] }, and the loader hands back just the items
    const raw = CONTENT.grants, list = Array.isArray(raw) ? raw : (raw && raw.items) || [];
    if (!list.length) return null;
    const g = { items: list, intro: 'for artists, from around the web. deadlines change, so always check the funder’s own page before applying.' };
    const d = new Date(), pad = (n) => String(n).padStart(2, '0');
    const today = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const M = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const nice = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? M[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1] : s; };
    const order = ['writers', 'musicians', 'visual artists', 'artists', 'general'];
    const live = g.items.filter((x) => x && x.title && x.link && x.show !== false && (!x.deadline || x.deadline >= today));
    const names = order.concat([...new Set(live.map((x) => x.section || 'general'))].filter((n) => !order.includes(n)));
    const sections = names.map((name) => ({
      name,
      items: live.filter((x) => (x.section || 'general') === name)
        .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'))
        .map((x) => Object.assign({}, x, { when: [x.deadline ? 'deadline ' + nice(x.deadline) : '', x.when || ''].filter(Boolean).join(' · ') }))
    })).filter((s) => s.items.length);
    if (!sections.length) return null;
    const more = [
      { label: 'nyfa source', url: 'https://source.nyfa.org/' },
      { label: 'artrabbit', url: 'https://www.artrabbit.com/artist-opportunities' },
      { label: 'funds for writers', url: 'https://fundsforwriters.com/grants/' },
      { label: 'creative capital opportunities', url: 'https://creative-capital.org/' }
    ];
    return { intro: g.intro || '', sections, more };
  }
  renderVals() {
    if (!this._seed) this._seed = Math.floor(Math.random() * 1e9);
    const defs = this.menuDefs();
    if (!this._mi) { this._mi = defs.map((d) => Math.floor(Math.random() * d.names.length)); this._mf = defs.map(() => 0); this._mfk = defs.map((d, k) => this.flecks(this._seed + 5000 + k * 7, 0.55)); }
    const menu = defs.map((d, k) => ({
      name: d.names[this._mi[k]],
      gen: d.gen,
      href: d.href,
      sw: 'sw' + this._mf[k],
      current: d.here ? 'page' : 'false',
      aria: d.names[this._mi[k]] + ' (' + d.gen + ')',
      fk: this._mfk[k]
    }));
    if (!this._ops) {
      const raw = (CONTENT.opportunities || []).filter((o) => o.open && o.title).map((o) => ({ t: o.title, where: o.where || '', d: o.description || '', pay: o.payment || '', n: Math.max(0, parseInt(o.applied, 10) || 0) }));
      this._ops = raw.map((o, k) => Object.assign({}, o, { rot: ((Math.random() - 0.5) * 2.4).toFixed(2), fk: this.flecks(this._seed + 900 + k * 13, 0.55) }));
    }
    // the grants list can be hidden from site settings (it keeps updating in the background); a short note shows in its place
    const S = CONTENT.settings || {}, grantsOff = S.grantsOnSite === false;
    if (this._grants === undefined) this._grants = this.grantVals();
    return {
      grants: grantsOff ? null : this._grants,
      grantsNote: grantsOff ? (S.grantsNote || '') : '',
      fkFoot: this._fkFoot || (this._fkFoot = this.flecks(Math.floor(Math.random() * 1e9), 1.6)),
      ops: this._ops,
      menu: menu,
      pick: this._pick || null,
      choose: (t) => { this._pick = this._pick === t ? null : t; this.forceUpdate(); },
      holdOn: () => { this._hold = true; },
      holdOff: () => { this._hold = false; }
    };
  }
}

export const files = ["opportunities", "settings", "grants"];
const defaults = {"menuRotation": "slowly"};
export async function mount(el) {
  await loadContent(files);
  render(html`<${Component} ...${pageProps(defaults)} part="page" />`, el);
  return () => render(null, el);
}
