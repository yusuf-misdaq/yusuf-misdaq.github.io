// moving backgrounds for the book pages (laptops only, by choice): a fixed canvas behind the page.
// kinds: road (brighton streets), rain (into solidity), butterflies (the butterfly gate), planes (spilling kingdoms),
// birds (the beautiful / palace prayers), taj (lefke automatic: naqshbandi caps wrapped in turbans).
// one animation loop, paused when the tab is hidden; nothing at all on phones, tablets or for reduced motion.
import { html, Component } from './vendor/preact-htm.js';

const R = (a, b) => a + Math.random() * (b - a);

export function motifWanted() {
  try {
    return matchMedia('(hover: hover) and (pointer: fine)').matches && innerWidth >= 900 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) { return false; }
}

// ---- sprites drawn once onto small canvases ----
function sprite(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; }

function planeSprite(col) {
  return sprite(64, 64, (g) => {
    g.fillStyle = col; g.translate(32, 32);
    g.beginPath(); // body pointing right
    g.ellipse(0, 0, 26, 3.6, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(4, 0); g.lineTo(-8, -20); g.lineTo(-13, -20); g.lineTo(-6, 0); g.lineTo(-13, 20); g.lineTo(-8, 20); g.closePath(); g.fill(); // wings
    g.beginPath(); g.moveTo(-18, 0); g.lineTo(-25, -9); g.lineTo(-28, -9); g.lineTo(-24, 0); g.lineTo(-28, 9); g.lineTo(-25, 9); g.closePath(); g.fill(); // tail
  });
}

function tajSprite(felt, cloth) {
  // a tall pointed felt cap (kulah) in panels, with a white turban wound round its base
  return sprite(90, 120, (g) => {
    g.translate(45, 0);
    g.fillStyle = felt; g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(7, 30, 20, 58, 22, 80); g.lineTo(-22, 80); g.bezierCurveTo(-20, 58, -7, 30, 0, 6); g.closePath(); g.fill();
    for (const x of [-12, -4, 4, 12]) { g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(x * 0.6, 44, x * 1.5, 80); g.stroke(); } // panels
    g.beginPath(); g.arc(0, 6, 2.6, 0, Math.PI * 2); g.fillStyle = felt; g.fill(); // the knot at the tip
    // turban: overlapping wraps, slightly tilted
    for (let k = 0; k < 4; k++) {
      const y = 76 + k * 8.5, tilt = (k % 2 ? 1 : -1) * 0.07;
      g.save(); g.translate(0, y); g.rotate(tilt);
      g.beginPath(); g.ellipse(0, 0, 36 - k * 1.5, 8.5, 0, 0, Math.PI * 2);
      g.fillStyle = cloth; g.fill(); g.strokeStyle = 'rgba(80,70,50,.22)'; g.lineWidth = 1.4; g.stroke();
      g.beginPath(); g.ellipse(0, 1.5, 30 - k * 1.5, 4.5, 0, 0.15, Math.PI - 0.15); g.strokeStyle = 'rgba(80,70,50,.12)'; g.stroke();
      g.restore();
    }
  });
}

// ---- the scenes ----
function scene(kind, W, H) {
  const s = { kind, items: [] };
  if (kind === 'rain') {
    for (let i = 0; i < 140; i++) s.items.push({ x: R(0, W), y: R(-H, H), l: R(10, 26), v: R(7, 13), a: R(0.18, 0.5) });
  } else if (kind === 'butterflies') {
    const cols = ['#B48AE0', '#F28DB2', '#7FB3F0', '#F5A85E', '#8FD39B', '#E36F6F'];
    for (let i = 0; i < 11; i++) s.items.push({ x: R(0, W), y: R(0, H), dir: R(0, Math.PI * 2), sp: R(0.5, 1.1), ph: R(0, 6), sz: R(14, 24), c: cols[i % cols.length], c2: cols[(i + 2) % cols.length] });
  } else if (kind === 'planes') {
    for (let i = 0; i < 4; i++) s.items.push(newPlane(W, H, true));
    s.sprite = planeSprite('#2B3E9E');
  } else if (kind === 'birds') {
    const n = 70, cx = R(W * 0.3, W * 0.7), cy = R(H * 0.3, H * 0.6);
    for (let i = 0; i < n; i++) s.items.push({ x: cx + R(-120, 120), y: cy + R(-70, 70), vx: R(-1, 1), vy: R(-1, 1), hue: R(0, 360) });
    s.goal = { x: cx, y: cy, t: 0 };
  } else if (kind === 'taj') {
    s.sprites = [tajSprite('#8B5A3C', '#FBF7EA'), tajSprite('#5E3A2A', '#F3EEDD'), tajSprite('#A9744F', '#FFFFFF')];
    for (let i = 0; i < 7; i++) s.items.push({ x: R(0, W), y: R(0, H), v: R(0.18, 0.42), sw: R(0, 6), sc: R(0.6, 1), k: i % 3 });
  } else if (kind === 'road') {
    s.off = 0;
  }
  return s;
}

function newPlane(W, H, anywhere) {
  const ltr = Math.random() < 0.6;
  return { ltr, x: anywhere ? R(0, W) : (ltr ? -80 : W + 80), y: R(H * 0.06, H * 0.9), v: R(0.5, 1.05), sc: R(0.45, 0.85), drift: R(-0.08, 0.08), trail: [] };
}

function step(g, s, W, H, t) {
  g.clearRect(0, 0, W, H);
  const k = s.kind;
  if (k === 'rain') {
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 1.1; g.lineCap = 'round';
    for (const d of s.items) {
      d.y += d.v; d.x += d.v * 0.12;
      if (d.y > H + 30) { d.y = R(-60, -10); d.x = R(-40, W); }
      g.globalAlpha = d.a; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - d.l * 0.12, d.y - d.l); g.stroke();
    }
    g.globalAlpha = 1;
  } else if (k === 'butterflies') {
    for (const b of s.items) {
      b.dir += R(-0.08, 0.08); b.x += Math.cos(b.dir) * b.sp; b.y += Math.sin(b.dir) * b.sp * 0.7 + Math.sin(t / 400 + b.ph) * 0.3;
      if (b.x < -30) b.x = W + 30; if (b.x > W + 30) b.x = -30; if (b.y < -30) b.y = H + 30; if (b.y > H + 30) b.y = -30;
      const flap = Math.abs(Math.sin(t / 110 + b.ph)) * 0.85 + 0.15;
      g.save(); g.translate(b.x, b.y); g.rotate(Math.cos(b.dir) * 0.35); g.globalAlpha = 0.75;
      for (const side of [-1, 1]) {
        g.save(); g.scale(side * flap, 1);
        g.fillStyle = b.c; g.beginPath(); g.ellipse(b.sz * 0.55, -b.sz * 0.35, b.sz * 0.6, b.sz * 0.42, -0.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = b.c2; g.beginPath(); g.ellipse(b.sz * 0.42, b.sz * 0.35, b.sz * 0.38, b.sz * 0.3, 0.5, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      g.fillStyle = '#4A2E6E'; g.beginPath(); g.ellipse(0, 0, 1.6, b.sz * 0.55, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
  } else if (k === 'planes') {
    for (let i = 0; i < s.items.length; i++) {
      const p = s.items[i];
      p.x += (p.ltr ? 1 : -1) * p.v; p.y += p.drift;
      p.trail.push([p.x - (p.ltr ? 1 : -1) * 22 * p.sc, p.y]); if (p.trail.length > 140) p.trail.shift();
      if (p.trail.length > 2) {
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.4 * p.sc; g.lineCap = 'round';
        g.beginPath(); g.moveTo(p.trail[0][0], p.trail[0][1]); for (const q of p.trail) g.lineTo(q[0], q[1]); g.stroke();
      }
      g.save(); g.translate(p.x, p.y); if (!p.ltr) g.scale(-1, 1); g.scale(p.sc, p.sc); g.globalAlpha = 0.55; g.drawImage(s.sprite, -32, -32); g.restore();
      if (p.x < -200 || p.x > W + 200) s.items[i] = newPlane(W, H, false);
    }
    g.globalAlpha = 1;
  } else if (k === 'birds') {
    const gl = s.goal; gl.t++;
    if (gl.t % 240 === 0) { gl.x = R(W * 0.15, W * 0.85); gl.y = R(H * 0.15, H * 0.8); }
    let mx = 0, my = 0; for (const b of s.items) { mx += b.x; my += b.y; } mx /= s.items.length; my /= s.items.length;
    for (const b of s.items) {
      b.vx += (gl.x - b.x) * 0.00035 + (mx - b.x) * 0.0006 + R(-0.12, 0.12);
      b.vy += (gl.y - b.y) * 0.00035 + (my - b.y) * 0.0006 + R(-0.12, 0.12);
      const sp = Math.hypot(b.vx, b.vy), max = 2.4; if (sp > max) { b.vx *= max / sp; b.vy *= max / sp; }
      b.x += b.vx; b.y += b.vy; b.hue = (b.hue + 0.8) % 360;
      const a = Math.atan2(b.vy, b.vx), w = Math.sin(t / 70 + b.hue) * 2.2;
      g.save(); g.translate(b.x, b.y); g.rotate(a);
      g.strokeStyle = 'hsl(' + b.hue + ',85%,55%)'; g.lineWidth = 1.8; g.lineCap = 'round'; g.globalAlpha = 0.8;
      g.beginPath(); g.moveTo(-4, -4 - w); g.lineTo(0, 0); g.lineTo(-4, 4 + w); g.stroke();
      g.restore();
    }
    g.globalAlpha = 1;
  } else if (k === 'taj') {
    for (const c of s.items) {
      c.y -= c.v; c.sw += 0.012;
      if (c.y < -140) { c.y = H + 60; c.x = R(0, W); }
      g.save(); g.translate(c.x + Math.sin(c.sw) * 14, c.y); g.rotate(Math.sin(c.sw * 0.8) * 0.12); g.scale(c.sc, c.sc);
      g.globalAlpha = 0.55; g.drawImage(s.sprites[c.k], -45, -60); g.restore();
    }
    g.globalAlpha = 1;
  } else if (k === 'road') {
    // a long road winding down the page, its centre line slowly passing by
    s.off = (s.off + 0.6) % 46;
    const path = (y) => W * 0.5 + Math.sin(y / 260) * W * 0.28 + Math.sin(y / 97) * 18;
    g.lineCap = 'round'; g.lineJoin = 'round';
    const draw = () => { g.beginPath(); for (let y = -40; y <= H + 40; y += 12) { const x = path(y); y === -40 ? g.moveTo(x, y) : g.lineTo(x, y); } };
    g.globalAlpha = 0.16; g.strokeStyle = '#2A2A28'; g.lineWidth = 150; draw(); g.stroke();
    g.globalAlpha = 0.22; g.strokeStyle = '#FFFFFF'; g.lineWidth = 3; g.setLineDash([22, 24]); g.lineDashOffset = -s.off; draw(); g.stroke(); g.setLineDash([]);
    g.globalAlpha = 0.12; g.strokeStyle = '#FFFFFF'; g.lineWidth = 2;
    for (const side of [-1, 1]) { g.beginPath(); for (let y = -40; y <= H + 40; y += 12) { const x = path(y) + side * 70; y === -40 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
    g.globalAlpha = 1;
  }
}

export class Motif extends Component {
  componentDidMount() {
    const c = this.c; if (!c) return;
    const g = c.getContext('2d');
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 1.5);
      this.W = innerWidth; this.H = innerHeight;
      c.width = Math.round(this.W * d); c.height = Math.round(this.H * d); g.setTransform(d, 0, 0, d, 0, 0);
      this.s = scene(this.props.kind, this.W, this.H);
    };
    size();
    this.onResize = () => { clearTimeout(this.rt); this.rt = setTimeout(size, 200); };
    addEventListener('resize', this.onResize);
    const loop = (t) => { this.raf = requestAnimationFrame(loop); if (document.hidden) return; step(g, this.s, this.W, this.H, t); };
    this.raf = requestAnimationFrame(loop);
  }
  componentWillUnmount() { cancelAnimationFrame(this.raf); removeEventListener('resize', this.onResize); clearTimeout(this.rt); }
  render() { return html`<canvas class="motif" aria-hidden="true" ref=${(el) => { this.c = el; }}></canvas>`; }
}
