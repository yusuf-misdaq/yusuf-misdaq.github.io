// the b-side player: b-sides, demos, sketches and unreleased tracks.
// a small pink disc pinned to the top-right corner. one click brings out floating buttons under its curve:
// play/pause, next, and "i", which opens the player page (bsides.html) in the same window.
// it lives in the shell, so the music keeps playing while visitors move between pages.
// kept light for phones: the title only runs while music plays, and nothing else moves.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { flecks } from './chrome.js';

const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fine = () => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } };

// light lapis flecks on the pink disc, the same recipe as the ticker and the project cards, new each visit
const SPECKS = flecks(Math.floor(Math.random() * 1e9), 0.8).filter((f) => { const dx = f.x - 50, dy = f.y - 50; return dx * dx + dy * dy < 44 * 44; });

// the disc's outline: one fixed hand-drawn ring (the same on every visit) whose thickness swells and thins like a pen line,
// plus a short stray stroke where the pen started
const RING = 'M99.77 48.70 Q99.82 50.00 99.79 51.30 Q99.76 52.61 99.66 53.91 Q99.56 55.21 99.40 56.50 Q99.23 57.80 99.00 59.08 Q98.78 60.37 98.49 61.64 Q98.21 62.92 97.86 64.18 Q97.51 65.44 97.10 66.68 Q96.68 67.92 96.18 69.13 Q95.68 70.34 95.10 71.51 Q94.52 72.68 93.85 73.81 Q93.18 74.93 92.42 75.99 Q91.67 77.06 90.83 78.06 Q90.00 79.06 89.10 80.00 Q88.21 80.94 87.27 81.82 Q86.32 82.71 85.35 83.54 Q84.37 84.37 83.38 85.17 Q82.38 85.96 81.37 86.73 Q80.37 87.50 79.35 88.24 Q78.33 88.99 77.29 89.71 Q76.26 90.44 75.21 91.13 Q74.15 91.83 73.07 92.49 Q71.99 93.15 70.87 93.76 Q69.75 94.36 68.60 94.90 Q67.44 95.44 66.25 95.90 Q65.06 96.36 63.84 96.72 Q62.62 97.09 61.37 97.37 Q60.13 97.65 58.87 97.84 Q57.61 98.03 56.34 98.14 Q55.07 98.26 53.80 98.30 Q52.53 98.35 51.27 98.34 Q50.00 98.33 48.74 98.27 Q47.47 98.20 46.22 98.09 Q44.96 97.98 43.70 97.82 Q42.45 97.66 41.21 97.44 Q39.96 97.22 38.73 96.93 Q37.50 96.64 36.29 96.27 Q35.08 95.91 33.90 95.47 Q32.71 95.03 31.56 94.51 Q30.41 94.00 29.30 93.41 Q28.18 92.82 27.10 92.18 Q26.02 91.54 24.97 90.85 Q23.92 90.16 22.90 89.44 Q21.87 88.72 20.86 87.97 Q19.86 87.22 18.86 86.45 Q17.87 85.69 16.88 84.89 Q15.90 84.10 14.93 83.27 Q13.96 82.45 13.02 81.58 Q12.07 80.71 11.17 79.79 Q10.26 78.87 9.41 77.89 Q8.56 76.91 7.79 75.86 Q7.01 74.82 6.32 73.71 Q5.63 72.61 5.03 71.45 Q4.44 70.29 3.94 69.08 Q3.44 67.87 3.03 66.63 Q2.62 65.40 2.29 64.13 Q1.96 62.87 1.70 61.60 Q1.44 60.32 1.24 59.04 Q1.04 57.75 0.90 56.47 Q0.75 55.18 0.65 53.88 Q0.56 52.59 0.52 51.30 Q0.48 50.00 0.50 48.70 Q0.52 47.41 0.62 46.11 Q0.71 44.82 0.88 43.53 Q1.06 42.25 1.31 40.98 Q1.57 39.71 1.91 38.45 Q2.25 37.20 2.66 35.98 Q3.07 34.75 3.56 33.55 Q4.04 32.36 4.57 31.18 Q5.11 30.01 5.68 28.86 Q6.26 27.71 6.88 26.59 Q7.49 25.46 8.14 24.35 Q8.79 23.24 9.48 22.15 Q10.16 21.06 10.90 19.99 Q11.63 18.93 12.42 17.90 Q13.21 16.87 14.06 15.89 Q14.91 14.91 15.84 14.00 Q16.76 13.09 17.76 12.25 Q18.76 11.42 19.82 10.67 Q20.88 9.92 22.00 9.27 Q23.12 8.61 24.29 8.05 Q25.45 7.48 26.65 6.99 Q27.84 6.51 29.05 6.09 Q30.26 5.67 31.48 5.30 Q32.70 4.94 33.92 4.61 Q35.15 4.29 36.37 4.00 Q37.60 3.71 38.82 3.45 Q40.05 3.19 41.28 2.97 Q42.52 2.75 43.76 2.58 Q45.00 2.40 46.25 2.29 Q47.49 2.17 48.75 2.12 Q50.00 2.07 51.25 2.09 Q52.51 2.11 53.76 2.21 Q55.01 2.31 56.26 2.47 Q57.50 2.64 58.73 2.87 Q59.97 3.10 61.19 3.38 Q62.42 3.67 63.63 3.99 Q64.84 4.32 66.05 4.69 Q67.25 5.06 68.45 5.47 Q69.64 5.88 70.83 6.34 Q72.01 6.80 73.18 7.31 Q74.35 7.83 75.49 8.41 Q76.63 8.99 77.73 9.65 Q78.84 10.31 79.89 11.05 Q80.94 11.79 81.93 12.62 Q82.92 13.44 83.83 14.34 Q84.75 15.25 85.60 16.22 Q86.45 17.18 87.22 18.21 Q88.00 19.23 88.72 20.29 Q89.44 21.34 90.11 22.43 Q90.78 23.52 91.42 24.62 Q92.05 25.72 92.66 26.84 Q93.27 27.95 93.85 29.09 Q94.43 30.22 94.99 31.37 Q95.54 32.52 96.06 33.69 Q96.58 34.87 97.04 36.07 Q97.51 37.27 97.91 38.50 Q98.31 39.73 98.64 40.99 Q98.96 42.25 99.19 43.53 Q99.43 44.81 99.57 46.10 Q99.71 47.39 99.77 48.70Z M97.58 48.76 Q97.69 50.00 97.70 51.25 Q97.72 52.50 97.63 53.75 Q97.55 55.00 97.37 56.24 Q97.20 57.48 96.96 58.70 Q96.73 59.93 96.45 61.15 Q96.18 62.37 95.88 63.59 Q95.58 64.81 95.25 66.03 Q94.92 67.24 94.52 68.44 Q94.12 69.64 93.61 70.80 Q93.11 71.96 92.47 73.06 Q91.83 74.15 91.05 75.15 Q90.28 76.16 89.39 77.07 Q88.51 77.98 87.56 78.81 Q86.61 79.65 85.65 80.44 Q84.69 81.23 83.75 82.03 Q82.82 82.82 81.92 83.64 Q81.03 84.46 80.16 85.31 Q79.29 86.17 78.41 87.04 Q77.54 87.91 76.63 88.76 Q75.72 89.61 74.76 90.41 Q73.79 91.20 72.75 91.91 Q71.72 92.63 70.63 93.25 Q69.53 93.87 68.39 94.40 Q67.25 94.94 66.08 95.40 Q64.90 95.86 63.70 96.25 Q62.50 96.63 61.26 96.92 Q60.03 97.21 58.79 97.40 Q57.54 97.59 56.28 97.70 Q55.02 97.81 53.76 97.76 Q52.50 97.72 51.25 97.55 Q50.00 97.39 48.77 97.15 Q47.54 96.90 46.33 96.63 Q45.13 96.36 43.93 96.09 Q42.74 95.83 41.55 95.59 Q40.36 95.35 39.17 95.12 Q37.97 94.89 36.78 94.63 Q35.59 94.36 34.41 94.02 Q33.23 93.68 32.09 93.23 Q30.96 92.77 29.88 92.19 Q28.80 91.61 27.78 90.93 Q26.77 90.24 25.80 89.49 Q24.84 88.74 23.91 87.97 Q22.97 87.20 22.05 86.43 Q21.12 85.66 20.18 84.91 Q19.25 84.16 18.30 83.40 Q17.36 82.64 16.43 81.85 Q15.51 81.06 14.62 80.21 Q13.74 79.37 12.92 78.45 Q12.10 77.54 11.35 76.56 Q10.60 75.59 9.91 74.56 Q9.22 73.54 8.57 72.49 Q7.92 71.44 7.29 70.37 Q6.65 69.30 6.03 68.21 Q5.41 67.12 4.82 65.99 Q4.23 64.87 3.70 63.71 Q3.17 62.55 2.74 61.34 Q2.31 60.14 2.01 58.89 Q1.71 57.65 1.53 56.38 Q1.35 55.11 1.29 53.83 Q1.22 52.56 1.23 51.28 Q1.25 50.00 1.31 48.73 Q1.37 47.45 1.48 46.18 Q1.58 44.91 1.74 43.65 Q1.89 42.38 2.12 41.13 Q2.35 39.87 2.68 38.64 Q3.02 37.41 3.46 36.22 Q3.90 35.02 4.44 33.87 Q4.98 32.72 5.59 31.61 Q6.19 30.49 6.81 29.40 Q7.44 28.31 8.05 27.22 Q8.66 26.13 9.25 25.02 Q9.84 23.92 10.43 22.80 Q11.02 21.68 11.65 20.57 Q12.28 19.46 13.01 18.40 Q13.73 17.34 14.57 16.37 Q15.41 15.41 16.38 14.57 Q17.35 13.74 18.43 13.04 Q19.50 12.34 20.65 11.76 Q21.80 11.19 22.98 10.70 Q24.17 10.22 25.35 9.79 Q26.54 9.36 27.71 8.97 Q28.89 8.57 30.06 8.20 Q31.22 7.82 32.39 7.48 Q33.55 7.14 34.72 6.85 Q35.88 6.55 37.05 6.30 Q38.22 6.05 39.40 5.84 Q40.57 5.63 41.74 5.43 Q42.91 5.24 44.08 5.04 Q45.25 4.85 46.43 4.64 Q47.61 4.43 48.81 4.23 Q50.00 4.03 51.21 3.87 Q52.43 3.71 53.65 3.64 Q54.88 3.57 56.11 3.62 Q57.34 3.68 58.55 3.88 Q59.76 4.07 60.95 4.40 Q62.13 4.72 63.29 5.13 Q64.45 5.53 65.59 5.98 Q66.73 6.42 67.87 6.86 Q69.01 7.31 70.16 7.74 Q71.31 8.17 72.48 8.61 Q73.65 9.04 74.81 9.53 Q75.97 10.01 77.10 10.57 Q78.24 11.14 79.31 11.81 Q80.38 12.49 81.36 13.28 Q82.35 14.07 83.26 14.95 Q84.16 15.84 85.00 16.79 Q85.83 17.74 86.62 18.72 Q87.41 19.71 88.17 20.71 Q88.93 21.72 89.66 22.74 Q90.39 23.77 91.03 24.86 Q91.66 25.95 92.27 27.05 Q92.87 28.16 93.43 29.28 Q94.00 30.41 94.41 31.60 Q94.81 32.80 95.12 34.02 Q95.43 35.24 95.68 36.47 Q95.92 37.70 96.13 38.92 Q96.35 40.15 96.55 41.37 Q96.75 42.59 96.95 43.82 Q97.14 45.04 97.31 46.28 Q97.48 47.51 97.58 48.76Z';
const RING_STRAY = 'M0.51 39.48 L1.11 36.77 L1.86 34.09 L2.76 31.46 L3.80 28.88 L4.98 26.35 L6.30 23.89 L7.76 21.51 L9.35 19.21 L11.06 16.99 L12.89 14.87 L14.84 12.85 L16.89 10.94 L19.06 9.15 L21.31 7.47';
const FILL = 'M99.47 48.71 Q99.52 50.00 99.49 51.30 Q99.46 52.59 99.36 53.89 Q99.26 55.18 99.10 56.46 Q98.93 57.75 98.71 59.03 Q98.49 60.31 98.20 61.57 Q97.92 62.84 97.57 64.09 Q97.23 65.35 96.81 66.58 Q96.40 67.81 95.90 69.01 Q95.41 70.22 94.83 71.38 Q94.25 72.55 93.58 73.66 Q92.92 74.78 92.17 75.84 Q91.41 76.89 90.59 77.89 Q89.76 78.89 88.87 79.82 Q87.98 80.75 87.04 81.63 Q86.10 82.50 85.13 83.33 Q84.16 84.16 83.17 84.95 Q82.18 85.74 81.18 86.50 Q80.18 87.26 79.16 88.01 Q78.15 88.75 77.12 89.47 Q76.10 90.19 75.05 90.88 Q74.00 91.57 72.93 92.23 Q71.85 92.88 70.74 93.49 Q69.63 94.09 68.48 94.62 Q67.34 95.16 66.15 95.62 Q64.97 96.07 63.75 96.44 Q62.54 96.80 61.30 97.08 Q60.07 97.35 58.81 97.54 Q57.56 97.73 56.30 97.85 Q55.04 97.96 53.78 98.00 Q52.52 98.05 51.26 98.04 Q50.00 98.03 48.74 97.97 Q47.49 97.90 46.24 97.79 Q44.99 97.69 43.74 97.52 Q42.50 97.36 41.26 97.14 Q40.03 96.92 38.80 96.63 Q37.58 96.35 36.38 95.99 Q35.18 95.63 34.00 95.19 Q32.82 94.75 31.68 94.24 Q30.53 93.72 29.43 93.14 Q28.32 92.56 27.24 91.92 Q26.17 91.28 25.13 90.59 Q24.08 89.91 23.07 89.19 Q22.05 88.47 21.05 87.73 Q20.05 86.99 19.06 86.23 Q18.07 85.46 17.09 84.67 Q16.11 83.89 15.15 83.07 Q14.19 82.25 13.25 81.39 Q12.31 80.52 11.41 79.61 Q10.51 78.69 9.66 77.72 Q8.81 76.75 8.04 75.71 Q7.27 74.67 6.58 73.57 Q5.90 72.47 5.30 71.32 Q4.71 70.16 4.21 68.97 Q3.72 67.77 3.31 66.53 Q2.90 65.30 2.58 64.05 Q2.25 62.79 1.99 61.53 Q1.74 60.26 1.54 58.98 Q1.34 57.71 1.19 56.43 Q1.05 55.15 0.95 53.86 Q0.86 52.58 0.82 51.29 Q0.78 50.00 0.80 48.71 Q0.82 47.42 0.92 46.14 Q1.01 44.85 1.18 43.57 Q1.35 42.29 1.61 41.03 Q1.86 39.77 2.20 38.52 Q2.54 37.28 2.95 36.06 Q3.36 34.85 3.84 33.65 Q4.32 32.46 4.85 31.30 Q5.38 30.13 5.95 28.99 Q6.53 27.85 7.14 26.73 Q7.75 25.61 8.40 24.50 Q9.04 23.40 9.72 22.32 Q10.41 21.23 11.13 20.18 Q11.86 19.12 12.65 18.09 Q13.43 17.07 14.28 16.10 Q15.13 15.13 16.05 14.22 Q16.96 13.31 17.95 12.48 Q18.94 11.65 20.00 10.91 Q21.06 10.17 22.17 9.52 Q23.29 8.86 24.44 8.30 Q25.60 7.74 26.79 7.26 Q27.98 6.78 29.18 6.36 Q30.39 5.94 31.60 5.58 Q32.81 5.22 34.03 4.90 Q35.24 4.57 36.46 4.29 Q37.67 4.00 38.89 3.74 Q40.11 3.49 41.34 3.27 Q42.56 3.05 43.80 2.88 Q45.03 2.70 46.27 2.59 Q47.51 2.47 48.75 2.42 Q50.00 2.37 51.25 2.39 Q52.49 2.41 53.74 2.51 Q54.98 2.61 56.22 2.77 Q57.45 2.94 58.68 3.17 Q59.91 3.39 61.12 3.67 Q62.34 3.96 63.54 4.28 Q64.75 4.61 65.95 4.98 Q67.14 5.34 68.33 5.75 Q69.52 6.16 70.70 6.61 Q71.88 7.07 73.04 7.58 Q74.20 8.09 75.33 8.67 Q76.47 9.24 77.56 9.90 Q78.66 10.55 79.71 11.29 Q80.75 12.03 81.73 12.85 Q82.72 13.67 83.63 14.56 Q84.54 15.46 85.38 16.42 Q86.22 17.38 87.00 18.40 Q87.77 19.42 88.48 20.47 Q89.20 21.52 89.86 22.60 Q90.53 23.68 91.16 24.77 Q91.79 25.87 92.40 26.98 Q93.00 28.09 93.58 29.21 Q94.16 30.34 94.71 31.48 Q95.26 32.63 95.78 33.79 Q96.29 34.96 96.76 36.15 Q97.22 37.35 97.62 38.57 Q98.02 39.79 98.34 41.04 Q98.66 42.29 98.89 43.56 Q99.13 44.84 99.27 46.12 Q99.41 47.41 99.47 48.71Z';

// a hand-drawn play triangle and pause bars, slightly wobbly, like a pen sketch
const SKETCH_PLAY = 'M41.6 37.8 C 42.1 44.6 41.4 55.2 42.3 62.4 M42.3 62.4 C 48.6 58.7 55.9 54.3 61.2 50.6 M61.2 50.6 C 55.4 46.8 47.9 41.9 41.1 38.3 M43.4 40.6 C 44 47 43.1 54.9 43.9 60.1';
const SKETCH_PAUSE = 'M43.2 39.1 C 43.6 45.8 42.7 54.1 43.5 61.2 M45.1 38.6 C 45.3 46 44.6 53.9 45.4 60.8 M55.2 38.9 C 55.7 46.1 54.8 54.4 55.6 61.4 M57.1 39.4 C 57.2 46.3 56.6 53.8 57.4 60.6';

// the disc itself, shared by the corner player and the big one on the player page (k keeps their path ids apart)
export function discArt(k, title, playing) {
  return html`<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <path id=${k + 'Top'} d="M 14 50 A 36 36 0 0 1 86 50" />
      <path id=${k + 'Bot'} d="M 13 50 A 37 37 0 0 0 87 50" />
    </defs>
    <path d=${FILL} class="bs-bg" />
    <path d=${RING} fill="#1E2B55" fill-rule="evenodd" />
    <path d=${RING_STRAY} fill="none" stroke="#1E2B55" stroke-width=".7" stroke-linecap="round" opacity=".8" />
    ${SPECKS.map((f) => html`<ellipse cx=${f.x} cy=${f.y} rx=${(f.w * 0.48).toFixed(2)} ry=${(f.h * 0.48).toFixed(2)} transform=${'rotate(' + f.r + ' ' + f.x + ' ' + f.y + ')'} fill="#1E2B55" opacity=${(f.o * 0.8).toFixed(2)} />`)}
    <path class="bs-sk" d=${playing ? SKETCH_PAUSE : SKETCH_PLAY} />
    <text class="bs-t"><textPath href=${'#' + k + 'Top'} class="bs-title" startOffset="2">${title}<animate attributeName="startOffset" begin="indefinite" repeatCount="indefinite" from="113" to="-200" dur="20s" /></textPath></text>
    <text class="bs-b"><textPath href=${'#' + k + 'Bot'} startOffset="50%" text-anchor="middle">b-side playa</textPath></text>
  </svg>`;
}

// runs the title right to left along the top of a disc; the first pass starts with the title in place at its beginning
export function runTitle(root, run) {
  const tp = root && root.querySelector('.bs-title'), an = tp && tp.querySelector('animate');
  if (!tp || !an || !tp.getComputedTextLength) return;
  // measure the whole title on a straight line: measured on the arc, browsers only count the letters that fit on it,
  // which made the scroll start over after the first stretch of a long title
  let L = 0;
  try {
    const svg = tp.ownerSVGElement, t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    const cs = getComputedStyle(tp.parentNode);
    t.setAttribute('visibility', 'hidden');
    ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'textTransform'].forEach((k) => { t.style[k] = cs[k]; });
    t.textContent = tp.textContent;
    svg.appendChild(t); L = t.getComputedTextLength(); t.remove();
  } catch (e) {}
  L = Math.max(L, tp.getComputedTextLength() || 0);
  const P = 113; // P: length of the top arc
  if (!run) { try { an.endElement(); } catch (e) {} tp.setAttribute('startOffset', '2'); return; }
  an.setAttribute('from', String(P));
  an.setAttribute('to', String(-L));
  an.setAttribute('dur', ((P + L) / 10.35).toFixed(1) + 's'); // 10.35 units a second
  // start, then move this disc's own clock forward so the title sits at its beginning (a negative start is ignored by browsers)
  try { const svg = an.ownerSVGElement; an.beginElement(); svg.setCurrentTime(svg.getCurrentTime() + (P - 2) / 10.35); } catch (e) {}
}

class BSide extends Component {
  constructor() {
    super();
    this.state = { open: false, playing: false, t: 0, d: 0 };
    this.fine = fine();
    // the player page talks to the player through this
    window.BSIDE = {
      list: () => this.list(),
      now: () => ({ i: this.idx(), playing: this.state.playing, t: this.state.t, d: this.state.d }),
      playAt: (i) => this.playAt(i),
      toggle: () => this.toggle(),
      next: () => this.skip()
    };
  }
  list() {
    return (window.CONTENT.songs || []).filter((x) => x.file).map((x) => ({ title: x.title || '', src: x.file }));
  }
  idx() {
    const n = this.list().length;
    if (this._i === undefined || this._i >= n) this._i = Math.floor(Math.random() * Math.max(1, n)); // a random first track each visit
    return this._i;
  }
  tell() { try { window.dispatchEvent(new CustomEvent('bside')); } catch (e) {} }
  audio() {
    if (!this._a) {
      const a = (this._a = new Audio());
      a.preload = 'none';
      a.addEventListener('ended', () => this.next());
      a.addEventListener('loadedmetadata', () => this.setState({ d: a.duration || 0 }, () => this.tell()));
      a.addEventListener('timeupdate', () => { const t = Math.floor(a.currentTime); if (t !== this.state.t) this.setState({ t }, () => this.tell()); });
      // pausing means stop: the floating buttons tuck away and the playa goes back to just the disc
      // (not when a track simply ends, or when the player moves on to another track)
      a.addEventListener('pause', () => { const stop = !a.ended && !this._sw; this.setState(stop ? { playing: false, open: false } : { playing: false }, () => this.tell()); });
      a.addEventListener('play', () => { this._sw = false; this.setState({ playing: true }, () => this.tell()); });
    }
    return this._a;
  }
  play() {
    const a = this.audio(), s = this.list()[this.idx()];
    if (!s) return;
    if (!a.src) a.src = s.src;
    if (!this._clicked) return this.withClick(a);
    a.play().catch(() => {});
  }
  // the very first song of a visit is preceded by the sound of a tape deck's play key going down
  // (a CC0 recording by submergent on freesound). the song is quietly started and paused inside the tap,
  // so phones still let it play once the click has finished.
  withClick(a) {
    this._clicked = true;
    const c = new Audio('media/audio/tape-click.mp3');
    let go = false;
    const start = () => { if (go) return; go = true; a.muted = false; a.play().catch(() => {}); };
    a.muted = true;
    this._sw = true;
    a.play().then(() => { if (!go) { this._sw = true; a.pause(); a.currentTime = 0; } }).catch(() => {});
    c.addEventListener('ended', start);
    c.addEventListener('error', start);
    c.play().catch(start);
    setTimeout(start, 1600);
  }
  toggle() { const a = this.audio(); a.paused ? this.play() : a.pause(); }
  playAt(i) {
    const a = this.audio(), s = this.list()[i];
    if (!s) return;
    this._i = i;
    this._sw = true; // switching tracks: the pause this causes is not a stop
    this.setState({ t: 0, d: 0 });
    a.src = s.src;
    if (!this._clicked) this.withClick(a);
    else a.play().catch(() => {});
    this.tell();
  }
  // pressing "next" sounds like a tape deck: one of six short clicks and clunks cut from a recording of a deck
  // rewinding (freesound, lukacafuka), picked at random and never the same twice running; the next song starts
  // as soon as the sound has finished. (a song ending on its own moves on silently.)
  skip() {
    if (!this._clicked) return this.next();
    if (this._skipping) return;
    this._skipping = true;
    let k;
    do { k = 1 + Math.floor(Math.random() * 6); } while (k === this._lastSkip);
    this._lastSkip = k;
    const a = this.audio();
    if (!a.paused) { this._sw = true; a.pause(); } // the song stops as the key goes down, like a real deck
    const c = new Audio('media/audio/tape-next-' + k + '.mp3');
    let go = false;
    const on = () => { if (go) return; go = true; this._skipping = false; this.next(); };
    c.addEventListener('ended', on);
    c.addEventListener('error', on);
    c.play().catch(on);
    setTimeout(on, 700);
  }
  next() {
    const n = this.list().length;
    let k = this.idx();
    if (n > 1) { do { k = Math.floor(Math.random() * n); } while (k === this._i); } // shuffle, never the same twice in a row
    this.playAt(k);
  }
  componentDidUpdate() { this.scroll(); }
  componentDidMount() {
    this.scroll();
    // measure the title again once the marker lettering has loaded
    // (ask for it outright: fonts.ready alone can say 'done' before the marker font has even started loading)
    const again = () => { this._sk = null; this.scroll(); };
    try { document.fonts.load('10px "Permanent Marker"').then(again); document.fonts.addEventListener('loadingdone', again); } catch (e) {}
  }
  // the title runs along the top of the disc: always on laptops, only while playing on phones
  scroll() {
    const run = this.state.playing || this.fine;
    const key = (this.list()[this.idx()] || {}).title + '|' + run;
    if (this._sk === key) return;
    this._sk = key;
    runTitle(this.base, run);
  }
  render(_, { open, playing, t, d }) {
    const list = this.list();
    if (!list.length) return null;
    const s = list[this.idx()];
    // the "i" is an ordinary link to the player page, so the site's page changer opens it in this same window
    const go = () => this.setState({ open: false });
    // while music plays the player softens to 70% so it sits in the background; a hover (or, on phones, a touch, for a few
    // seconds) brings it back to full. on phones the first tap on a faded, playing disc only wakes it (the pause sign pulses
    // once); a second tap while it's awake pauses
    return html`<div class=${'bside' + (open ? ' open' : '') + (playing ? ' on' : '') + (this.state.awake ? ' awake' : '') + (this.state.pulse ? ' pulse' : '')} onPointerDown=${(e) => { if (e.pointerType !== 'mouse') { this._touch = true; this._wasAwake = !!this.state.awake; clearTimeout(this._aw); this.setState({ awake: true }); this._aw = setTimeout(() => this.setState({ awake: false }), 4000); } else this._touch = false; }}>
      <button class="bs-disc" type="button" aria-expanded=${open ? 'true' : 'false'} aria-label=${'b-side playa' + (playing ? ', playing ' + s.title : '') + (playing ? ', pause' : ', play')} onClick=${() => { if (playing && this._touch && !this._wasAwake) { this._wasAwake = true; this.setState({ pulse: true }); clearTimeout(this._pl); this._pl = setTimeout(() => this.setState({ pulse: false }), 500); return; } if (playing) this.toggle(); else { this.play(); this.setState({ open: true }); } }}>
        ${discArt('bs', s.title, playing)}
      </button>
      ${open ? html`<div class="bs-float">
        <button class="bs-f bs-f1" type="button" aria-label=${playing ? 'pause' : 'play'} onClick=${() => this.toggle()}>
          ${playing ? html`<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2" width="2.8" height="10" rx=".6" fill="currentColor" /><rect x="8.2" y="2" width="2.8" height="10" rx=".6" fill="currentColor" /></svg>`
            : html`<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2 L12 7 L4 12 Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round" /></svg>`}
        </button>
        <button class="bs-f bs-f2" type="button" aria-label="next track" onClick=${() => this.skip()}>
          <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 2.5 L8.5 7 L2.5 11.5 Z" fill="currentColor" /><rect x="9.4" y="2.5" width="2.1" height="9" rx=".5" fill="currentColor" /></svg>
        </button>
        <a class="bs-f bs-f3" href="bsides.html" aria-label="open the b-side player page" onClick=${go}>i</a>
        <span class="bs-time" aria-label="time">${fmt(t)} / ${d ? fmt(d) : '–:––'}</span>
      </div>` : null}
    </div>`;
  }
}

export async function mountBSide() {
  await loadContent(['songs', 'settings']);
  if (document.getElementById('bside')) return;
  const el = document.createElement('div');
  el.id = 'bside';
  document.body.appendChild(el);
  render(html`<${BSide} />`, el);
}
