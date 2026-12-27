// lineage: two tabs, mortal | eternal.
//   mortal  – a family tree drawn upwards from Yusuf at the bottom to parents, grandparents and on. each person names
//             their father and mother by key (content/lineage.json, editor: "Lineage"), and only listed people are
//             drawn, so the tree is always joined up with no empty places. joins are gold double lines meeting at a
//             small star. anyone can have a photo and a few words.
//   eternal – the Naqshbandi golden chain, numbered, then the shaykhs who followed, stepping in.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header } from './chrome.js';

const dates = (p) => [p.born && 'b. ' + p.born, p.died && 'd. ' + p.died].filter(Boolean).join(' · ');
const star = (x, y, r) => {
  let d = '';
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); }
  return d + 'Z';
};

class Tree extends Component {
  constructor(p) { super(p); this.state = { rows: null, w: 0 }; this.cards = {}; }
  componentDidMount() {
    this.onResize = () => { this.setState({ rows: null }); };
    addEventListener('resize', this.onResize);
    this.measure();
  }
  componentWillUnmount() { removeEventListener('resize', this.onResize); }
  componentDidUpdate() { if (!this.state.rows) this.measure(); }
  layout() {
    const people = (this.props.people || []).filter((p) => p && p.name && !p.hidden);
    const by = {};
    people.forEach((p) => { if (p.key) by[String(p.key).trim().toLowerCase()] = p; });
    const root = by.yusuf || people[0];
    if (!root) return null;
    const nodes = [], seen = new Set();
    let units = 0, depth = 0;
    const place = (p, d) => {
      const key = String(p.key || p.name).toLowerCase();
      seen.add(key);
      depth = Math.max(depth, d);
      const ps = [p.father, p.mother].map((k) => k && by[String(k).trim().toLowerCase()]).filter((q) => q && !seen.has(String(q.key || q.name).toLowerCase()));
      const n = { p, d, key, parents: [] };
      nodes.push(n);
      if (!ps.length) { n.x = units + 0.5; units += 1; }
      else { n.parents = ps.map((q) => place(q, d + 1)); n.x = n.parents.reduce((s, q) => s + q.x, 0) / n.parents.length; }
      return n;
    };
    place(root, 0);
    return { nodes, units, depth };
  }
  measure() {
    const L = this.layout();
    if (!L) return;
    requestAnimationFrame(() => {
      const rows = new Array(L.depth + 1).fill(0), hs = {};
      L.nodes.forEach((n) => { const el = this.cards[n.key]; if (el) { hs[n.key] = el.offsetHeight; rows[n.d] = Math.max(rows[n.d], el.offsetHeight); } });
      this.setState({ rows, hs }, () => {
        // phones: start with yusuf in the middle of the view
        const sc = this.base && this.base.closest('.lg-scroll');
        const me = this.cards[L.nodes[0].key];
        if (sc && me && !this.centred) { this.centred = true; sc.scrollLeft = me.offsetLeft + me.offsetWidth / 2 - sc.clientWidth / 2; }
      });
    });
  }
  render() {
    const L = this.layout();
    if (!L) return html`<p class="lg-empty">the tree is still being written.</p>`;
    const narrow = typeof innerWidth !== 'undefined' && innerWidth < 700;
    const W = narrow ? 148 : 190, G = narrow ? 16 : 30, VG = narrow ? 70 : 90, U = W + G;
    const rows = this.state.rows || new Array(L.depth + 1).fill(120);
    // rows run from the oldest generation at the top down to yusuf at the bottom
    const top = (d) => { let y = 20; for (let k = L.depth; k > d; k--) y += rows[k] + VG; return y; };
    const width = Math.max(L.units * U, W + 40), height = top(0) + rows[0] + 20;
    const lines = [];
    L.nodes.forEach((n) => {
      if (!n.parents.length) return;
      const cx = n.x * U, cy = top(n.d), jy = cy - VG * 0.42;
      { const s = `M${cx} ${cy}V${jy}`; lines.push(html`<path class="lg-l" d=${s} />`, html`<path class="lg-li" d=${s} />`); }
      n.parents.forEach((q) => {
        const px = q.x * U, py = top(q.d) + ((this.state.hs && this.state.hs[q.key]) || rows[q.d]);
        const d = `M${cx} ${jy}C${cx} ${jy - VG * 0.35} ${px} ${py + VG * 0.45} ${px} ${py}`;
        lines.push(html`<path class="lg-l" d=${d} />`, html`<path class="lg-li" d=${d} />`, html`<circle class="lg-dot" cx=${px} cy=${py + 3} r="2.6" />`);
      });
      lines.push(html`<path class="lg-star" d=${star(cx, jy, 8)} />`);
    });
    return html`<div class="lg-tree" style=${{ width: width + 'px', height: height + 'px' }}>
      <svg class="lg-lines" width=${width} height=${height} aria-hidden="true">${lines}</svg>
      ${L.nodes.map((n) => html`<div class=${'lg-card' + (n.d === 0 ? ' root' : '')} ref=${(el) => { this.cards[n.key] = el; }} style=${{ left: n.x * U - W / 2 + 'px', top: top(n.d) + 'px', width: W + 'px' }}>
        ${n.p.image ? html`<img src=${n.p.image} alt="" onLoad=${() => this.setState({ rows: null })} />` : null}
        <b class="lg-n">${n.p.name}</b>
        ${dates(n.p) ? html`<span class="lg-d">${dates(n.p)}</span>` : null}
        ${n.p.text ? html`<p class="lg-t">${n.p.text}</p>` : null}
      </div>`)}
    </div>`;
  }
}

function Chain({ list }) {
  const items = (list || []).filter((e) => e && e.name && !e.hidden);
  return html`<ol class="lg-chain">
    ${items.map((e) => html`<li class=${'lg-link' + (e.indent ? ' in' : '')} style=${{ '--in': +e.indent || 0 }}>
      <span class="lg-mark" aria-hidden=${e.number ? null : 'true'}>${e.number ? html`<b>${e.number}</b>` : html`<svg viewBox="-10 -10 20 20"><path d=${star(0, 0, 8)} /></svg>`}</span>
      <div class="lg-body">
        <b class="lg-n">${e.name}</b>
        ${e.note ? html`<span class="lg-d">${e.note}</span>` : null}
        ${(() => { const ims = [e.image, ...(e.images || [])].filter(Boolean); return ims.length ? html`<div class="lg-ims">${ims.map((s) => html`<img src=${s} alt="" loading="lazy" />`)}</div>` : null; })()}
        ${e.text ? html`<p class="lg-t">${e.text}</p>` : null}
      </div>
    </li>`)}
  </ol>`;
}

class Lineage extends Component {
  constructor() { super(); this.state = { tab: location.hash === '#eternal' ? 'eternal' : 'mortal' }; }
  go(tab) { this.setState({ tab }); try { history.replaceState(null, '', tab === 'eternal' ? '#eternal' : location.pathname + location.search); } catch {} }
  render() {
    const L = window.CONTENT.lineage || {}, { tab } = this.state;
    return html`<div class="page">
      <${Header} here="lineage" />
      <main class="lg">
        <h1 class="lg-title" aria-label="lineage"><span aria-hidden="true">line ~</span><img class="lg-orb" src="media/images/lineage-orb.webp" alt="" width="360" height="360" /><span aria-hidden="true">~ age</span></h1>
        <nav class="lg-tabs" role="tablist" aria-label="lineage">
          <button type="button" role="tab" aria-selected=${tab === 'mortal'} class=${tab === 'mortal' ? 'on' : ''} onClick=${() => this.go('mortal')}>mortal</button>
          <span aria-hidden="true">|</span>
          <button type="button" role="tab" aria-selected=${tab === 'eternal'} class=${tab === 'eternal' ? 'on' : ''} onClick=${() => this.go('eternal')}>eternal</button>
        </nav>
        ${tab === 'mortal'
          ? html`<div class="lg-scroll"><${Tree} people=${L.mortal} /></div>`
          : html`<${Chain} list=${L.eternal} />`}
      </main>
    </div>`;
  }
}

export const files = ['settings', 'lineage'];
export async function mount(el) {
  await loadContent(files);
  render(html`<${Lineage} />`, el);
  return () => render(null, el);
}
