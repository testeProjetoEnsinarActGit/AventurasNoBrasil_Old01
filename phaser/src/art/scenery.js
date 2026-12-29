// Cenários desenhados em canvas 2D (design.md §7). Luz do alto à esquerda; longe claro e frio, perto escuro.
// Também exporta o kit de desenho usado por props.js e icons.js.
import { applyFrames, texScale } from './bake.js';
import { C } from '../constants.js';
import { createRng } from '../logic/rng.js';

const W = 854;
export const TAU = Math.PI * 2;

// ---------- Kit ----------
export function bake(scene, key, w, h, frames, draw /* (ctx, i) => void */) {
  if (scene.textures.exists(key)) return;
  const S = texScale(scene);
  const canvas = scene.textures.createCanvas(key, w * frames * S, h * S);
  const ctx = canvas.getContext();
  for (let i = 0; i < frames; i++) {
    ctx.save();
    ctx.setTransform(S, 0, 0, S, i * w * S, 0);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    draw(ctx, i);
    ctx.restore();
  }
  canvas.refresh();
  applyFrames(scene, key, w, h, frames, S);
}

const channels = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
export const rgb = (n, a = 1) => `rgba(${channels(n).join(',')},${a})`;
export function mix(a, b, t) {
  const x = channels(a);
  const y = channels(b);
  return x.reduce((acc, v, i) => (acc << 8) | Math.round(v + (y[i] - v) * t), 0);
}
export const light = (c, t) => mix(c, 0xffffff, t);
export const dark = (c, t) => mix(c, C.ink, t);

const addStops = (grad, stops) => {
  for (const [offset, color, alpha = 1] of stops) grad.addColorStop(offset, rgb(color, alpha));
  return grad;
};
export const lin = (ctx, x0, y0, x1, y1, stops) => addStops(ctx.createLinearGradient(x0, y0, x1, y1), stops);
export const rad = (ctx, x, y, r0, r1, stops) => addStops(ctx.createRadialGradient(x, y, r0, x, y, r1), stops);

export function ellipse(ctx, x, y, rx, ry = rx, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
}
export function poly(ctx, points, close = true) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
}
/** Contorno suave e fechado pelos pontos médios. */
export function blob(ctx, points) {
  const n = points.length;
  const mid = (i) => [(points[i % n][0] + points[(i + 1) % n][0]) / 2, (points[i % n][1] + points[(i + 1) % n][1]) / 2];
  ctx.beginPath();
  ctx.moveTo(...mid(n - 1));
  for (let i = 0; i < n; i++) ctx.quadraticCurveTo(points[i][0], points[i][1], ...mid(i));
  ctx.closePath();
}
export function fill(ctx, style) {
  ctx.fillStyle = typeof style === 'number' ? rgb(style) : style;
  ctx.fill();
}
export function stroke(ctx, style, width) {
  ctx.strokeStyle = typeof style === 'number' ? rgb(style) : style;
  ctx.lineWidth = width;
  ctx.stroke();
}
/** Preenche e contorna com ink (objetos; fundos não têm contorno). */
export function inked(ctx, style, width = 3) {
  stroke(ctx, C.ink, width * 2);
  fill(ctx, style);
}
export function rect(ctx, x, y, w, h, style) {
  ctx.fillStyle = typeof style === 'number' ? rgb(style) : style;
  ctx.fillRect(x, y, w, h);
}

/** Folha em amêndoa a partir da base (x,y). */
export function leaf(ctx, x, y, len, angle, width, style) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const p = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(...p(len * 0.45, -width), ...p(len, 0));
  ctx.quadraticCurveTo(...p(len * 0.45, width), x, y);
  ctx.closePath();
  fill(ctx, style);
}

/** Fronde de palmeira: nervura curva com folíolos. */
export function frond(ctx, x, y, angle, len, droop, color, width = 1) {
  const ex = x + Math.cos(angle) * len;
  const ey = y + Math.sin(angle) * len + droop;
  const mx = x + Math.cos(angle) * len * 0.55;
  const my = y + Math.sin(angle) * len * 0.55 - droop * 0.35;
  const at = (t) => [(1 - t) ** 2 * x + 2 * (1 - t) * t * mx + t * t * ex, (1 - t) ** 2 * y + 2 * (1 - t) * t * my + t * t * ey];
  for (let k = 1; k <= 11; k++) {
    const t = k / 12;
    const [px, py] = at(t);
    const [qx, qy] = at(t + 0.04);
    const a = Math.atan2(qy - py, qx - px);
    const l = len * 0.34 * (1 - t * 0.55) * width;
    leaf(ctx, px, py, l, a + 1.05, l * 0.2, color);
    leaf(ctx, px, py, l, a - 1.05, l * 0.2, light(color, 0.14));
  }
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx, my, ex, ey);
  stroke(ctx, light(color, 0.22), Math.max(1, len * 0.025));
}

/** Desenha em x-W, x e x+W para a camada repetir sem emenda. Não sorteie dentro de fn. */
const wrap = (ctx, fn) => {
  for (const dx of [-W, 0, W]) {
    ctx.save();
    ctx.translate(dx, 0);
    fn();
    ctx.restore();
  }
};

/** Soma de senos com ciclos inteiros em W: periódica por construção. */
const wave = (terms) => (x) => terms.reduce((s, [n, amp, ph = 0]) => s + Math.sin((x / W) * TAU * n + ph) * amp, 0);

/** Preenche abaixo do perfil y(x) até a base h. */
function ridge(ctx, h, y, style) {
  ctx.beginPath();
  ctx.moveTo(-8, h + 4);
  for (let x = -8; x <= W + 8; x += 2) ctx.lineTo(x, y(x));
  ctx.lineTo(W + 8, h + 4);
  ctx.closePath();
  fill(ctx, style);
}

/** Espalha n itens sorteados antes e desenha cada um com emenda. */
function scatter(ctx, rng, n, make, draw) {
  const items = Array.from({ length: n }, (_, i) => make(rng, i));
  for (const it of items) wrap(ctx, () => draw(it));
}

/** Copa arredondada em três tons, iluminada do alto à esquerda. */
export function crown(ctx, x, y, r, base) {
  const lumps = [[-0.62, 0.18, 0.62], [0.6, 0.2, 0.62], [0, -0.28, 0.82], [0.02, 0.3, 0.8]];
  for (const [dx, dy, k] of lumps) {
    ellipse(ctx, x + dx * r, y + dy * r, r * k);
    fill(ctx, base);
  }
  for (const [dx, dy, k] of [[-0.72, 0, 0.4], [-0.14, -0.5, 0.5], [0.46, 0.02, 0.36]]) {
    ellipse(ctx, x + dx * r, y + dy * r, r * k, r * k * 0.8);
    fill(ctx, light(base, 0.1));
  }
  for (const [dx, dy] of [[-0.8, -0.14], [-0.3, -0.74], [0.02, -0.82], [-0.5, -0.45], [0.36, -0.2]]) leaf(ctx, x + dx * r, y + dy * r, r * 0.34, -0.5, r * 0.11, light(base, 0.22));
}

function puff(ctx, x, y, s, top, bottom) {
  ctx.beginPath();
  for (const [dx, dy, r] of [[-46, 6, 17], [-22, -6, 26], [8, -14, 32], [36, -3, 24], [56, 8, 15]]) {
    ctx.moveTo(x + dx * s + r * s, y + dy * s);
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
  }
  ctx.roundRect(x - 62 * s, y + 4 * s, 132 * s, 20 * s, 10 * s);
  fill(ctx, lin(ctx, 0, y - 45 * s, 0, y + 24 * s, [[0, top], [0.55, top], [1, bottom]]));
}

// ---------- Céus ----------
function skyBase(ctx, stops) {
  rect(ctx, 0, 0, W, 480, lin(ctx, 0, 0, 0, 480, stops));
}

function glow(ctx, x, y, r, color, alpha) {
  rect(ctx, x - r, y - r, r * 2, r * 2, rad(ctx, x, y, 0, r, [[0, color, alpha], [0.35, color, alpha * 0.45], [0.7, color, alpha * 0.12], [1, color, 0]]));
}

function skyDay(ctx) {
  skyBase(ctx, [[0, 0x2f9fe0], [0.35, 0x66c8f0], [0.62, C.skyLight], [0.75, 0xfdf3d8], [1, 0xfbe8c0]]);
  glow(ctx, 188, 82, 150, 0xfffdf0, 0.8);
  ellipse(ctx, 188, 82, 34);
  fill(ctx, rad(ctx, 178, 72, 2, 40, [[0, 0xffffff], [0.6, 0xfff0a8], [1, C.gold]]));
  for (const [x, y, s] of [[520, 70, 0.34], [640, 128, 0.22], [330, 150, 0.2]]) puff(ctx, x, y, s, 0xf4fcff, 0xc4e6f6);
}

function skyDusk(ctx) {
  skyBase(ctx, [[0, 0x2c2466], [0.25, C.violet], [0.45, 0xb8559a], [0.6, 0xf4707a], [0.72, C.dusk], [0.85, 0xffd08a], [1, 0xffe2a8]]);
  const rng = createRng(41);
  for (let i = 0; i < 40; i++) {
    ellipse(ctx, rng.int(0, W), rng.int(4, 120), 0.5 + rng.next());
    fill(ctx, rgb(0xfff6e0, 0.25 + rng.next() * 0.5));
  }
  glow(ctx, 240, 262, 230, 0xffd27a, 0.8);
  ellipse(ctx, 240, 262, 50);
  fill(ctx, lin(ctx, 0, 212, 0, 312, [[0, 0xfff5c4], [1, 0xffb257]]));
  for (const [x, y, w, a] of [[120, 236, 150, 0.55], [330, 205, 190, 0.45], [640, 170, 230, 0.4], [760, 246, 160, 0.5], [500, 280, 130, 0.45], [90, 130, 120, 0.3]]) {
    for (const [dx, dy, kw, kh] of [[0, 0, 0.5, 4.5], [-0.16, -3, 0.24, 4], [0.2, 3, 0.34, 3], [-0.32, 2, 0.26, 2.2]]) {
      ellipse(ctx, x + dx * w, y + dy, w * kw, kh);
      fill(ctx, rgb(0x8d3f86, a * 0.6));
    }
    ellipse(ctx, x + 10, y + 6, w * 0.34, 1.4);
    fill(ctx, rgb(0xffc48a, a + 0.2));
  }
}

function skyNight(ctx) {
  skyBase(ctx, [[0, 0x0d0f30], [0.45, C.night], [0.75, 0x3a2f72], [1, C.violet]]);
  // Via láctea discreta, periódica para repetir sem emenda.
  scatter(ctx, createRng(98), 46, (r, i) => ({ x: (i * W) / 46, y: 130 + Math.sin((i / 46) * TAU) * 56 + r.int(-18, 18), r: 34 + r.next() * 40 }), ({ x, y, r }) => glow(ctx, x, y, r, 0x9fb0ff, 0.075));
  const rng = createRng(97);
  for (let i = 0; i < 170; i++) {
    ellipse(ctx, rng.int(0, W), rng.int(2, 340), 0.4 + rng.next() * 0.9);
    fill(ctx, rgb(rng.pick([0xffffff, 0xcfe0ff, 0xffeeb8]), 0.3 + rng.next() * 0.65));
  }
  for (const [x, y] of [[122, 92], [300, 40], [520, 76], [746, 130], [420, 22]]) {
    poly(ctx, [[x, y - 7], [x + 1.6, y - 1.6], [x + 7, y], [x + 1.6, y + 1.6], [x, y + 7], [x - 1.6, y + 1.6], [x - 7, y], [x - 1.6, y - 1.6]]);
    fill(ctx, 0xfff6d0);
  }
  glow(ctx, 652, 58, 110, 0xc8d4ff, 0.4);
  ellipse(ctx, 652, 58, 27);
  fill(ctx, rad(ctx, 642, 48, 2, 36, [[0, 0xffffff], [1, 0xd9dcf5]]));
  for (const [dx, dy, r] of [[8, -6, 6], [-6, 9, 4.5], [11, 11, 3], [-11, -7, 2.5]]) {
    ellipse(ctx, 652 + dx, 58 + dy, r);
    fill(ctx, rgb(0xaab0dc, 0.55));
  }
}

// ---------- Praia ----------
function clouds(ctx) {
  for (const [x, y, s] of [[70, 62, 0.92], [300, 92, 0.55], [508, 52, 0.7], [742, 86, 1.0]]) {
    wrap(ctx, () => {
      puff(ctx, x, y, s, 0xffffff, 0xbfe0f4);
      puff(ctx, x + 40 * s, y + 14 * s, s * 0.55, 0xffffff, 0xd2ecf8);
    });
  }
}

/** Morros tipo pão de açúcar, com mata no pé. */
function hills(ctx) {
  const h = 160;
  const dome = (x, w, top, color) => wrap(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(x - w, h + 4);
    ctx.bezierCurveTo(x - w * 0.55, h - 10, x - w * 0.5, top, x - w * 0.02, top);
    ctx.bezierCurveTo(x + w * 0.42, top + 2, x + w * 0.4, h - 30, x + w, h + 4);
    ctx.closePath();
    fill(ctx, lin(ctx, 0, top, 0, 140, [[0, color], [1, light(color, 0.28)]]));
    ctx.save();
    ctx.clip();
    ellipse(ctx, x + w * 0.42, h - 30, w * 0.34, (h - top) * 0.75, -0.25);
    fill(ctx, rgb(0x3d6f9e, 0.16));
    ellipse(ctx, x - w * 0.22, top + 22, w * 0.09, 30, 0.45);
    fill(ctx, rgb(0xffffff, 0.14));
    ctx.restore();
  });
  dome(250, 150, 58, 0x8cc3d2);
  dome(620, 190, 44, 0x93c6d6);
  dome(800, 110, 82, 0x8cc3d2);
  dome(112, 118, 24, 0x5fa89c);
  dome(178, 96, 74, 0x5fa89c);
  dome(486, 92, 62, 0x5fa89c);
  const y = (x) => 116 + wave([[3, 9, 1], [7, 5, 2], [17, 2]])(x);
  ridge(ctx, h, y, lin(ctx, 0, 100, 0, 145, [[0, 0x4f9e86], [1, 0x6cb59a]]));
  scatter(ctx, createRng(5), 60, (r) => ({ x: r.int(0, W), dy: r.int(2, 14), rr: 4 + r.next() * 6 }), ({ x, dy, rr }) => {
    ellipse(ctx, x, y(x) + dy * 0.4, rr, rr * 0.85);
    fill(ctx, 0x4f9e86);
    ellipse(ctx, x - rr * 0.3, y(x) + dy * 0.4 - rr * 0.3, rr * 0.55, rr * 0.45);
    fill(ctx, 0x67b394);
  });
}

function seaFar(ctx) {
  rect(ctx, 0, 0, W, 120, lin(ctx, 0, 0, 0, 120, [[0, 0x4fb4cc], [0.18, C.sea], [0.6, 0x27bcc4], [1, 0x6fdcc8]]));
  rect(ctx, 0, 0, W, 2, rgb(0xd5f4f6, 0.85));
  scatter(ctx, createRng(11), 150, (r) => {
    const t = r.next();
    return { x: r.int(0, W), y: 5 + t * t * 108, len: 5 + t * 24 + r.next() * 8, a: 0.2 + r.next() * 0.4, dk: r.next() < 0.35 };
  }, ({ x, y, len, a, dk }) => {
    ctx.beginPath();
    ctx.roundRect(x, y, len, dk ? 2 : 1.4, 1);
    fill(ctx, rgb(dk ? C.seaDark : 0xeaffff, dk ? a * 0.6 : a));
  });
  // Trilha de brilho sob o sol (188 no céu).
  scatter(ctx, createRng(12), 46, (r) => ({ x: 188 + (r.next() - 0.5) * 130, y: 4 + r.next() * 60, len: 4 + r.next() * 12 }), ({ x, y, len }) => {
    ctx.beginPath();
    ctx.roundRect(x - len / 2, y, len, 1.6, 1);
    fill(ctx, rgb(0xfffbe0, 0.75));
  });
}

function crest(ctx) {
  const w = 214;
  const y = (x) => 15 - Math.pow(Math.abs(Math.sin((x / w) * Math.PI * 2)), 1.6) * 9 - Math.sin((x / w) * TAU * 3) * 1.2;
  const lip = (x) => y(x) + 2.8 + Math.sin((x / w) * TAU * 5) * 1.4;
  ctx.beginPath();
  for (let x = -8; x <= w + 8; x += 2) ctx.lineTo(x, lip(x));
  ctx.lineTo(w + 8, 44);
  ctx.lineTo(-8, 44);
  ctx.closePath();
  fill(ctx, lin(ctx, 0, 8, 0, 40, [[0, 0x55d0d2], [0.45, C.sea], [1, C.sea, 0]]));
  ctx.beginPath();
  for (let x = -8; x <= w + 8; x += 2) ctx.lineTo(x, y(x));
  for (let x = w + 8; x >= -8; x -= 2) ctx.lineTo(x, lip(x) + 0.4);
  ctx.closePath();
  fill(ctx, rgb(C.foam, 0.9));
  for (const [x, yy, r] of [[46, 14, 1.6], [53, 18, 1], [150, 13, 1.4], [160, 19, 0.9], [99, 20, 1.2]]) {
    ellipse(ctx, x, yy, r);
    fill(ctx, rgb(C.foam, 0.8));
  }
  for (const [x, yy, len] of [[14, 24, 22], [70, 19, 14], [118, 27, 30], [176, 21, 16], [-38, 27, 30]]) {
    for (const dx of [-w, 0, w]) {
      ctx.beginPath();
      ctx.roundRect(x + dx, yy, len, 1.8, 1);
      fill(ctx, rgb(C.foam, 0.55));
    }
  }
}

function distantPalm(ctx, x, base, height, lean, size) {
  const tx = x + lean;
  const ty = base - height;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x + lean * 0.15, base - height * 0.6, tx, ty);
  stroke(ctx, 0x7c7468, 7 * size);
  ctx.beginPath();
  ctx.moveTo(x - 1.5 * size, base);
  ctx.quadraticCurveTo(x + lean * 0.15 - 1.5 * size, base - height * 0.6, tx - 1.5 * size, ty);
  stroke(ctx, 0x9c9480, 3 * size);
  for (const [a, l, d] of [[-2.95, 54, 20], [-2.35, 50, 8], [-1.65, 36, 2], [-0.85, 48, 8], [-0.2, 56, 22], [0.45, 38, 14], [2.7, 40, 14]]) {
    frond(ctx, tx, ty, a, l * size, d * size, a < -1.6 ? 0x3f9078 : 0x327c6c);
  }
  for (const [dx, dy] of [[-5, 4], [4, 5], [0, 9]]) {
    ellipse(ctx, tx + dx * size, ty + dy * size, 4.6 * size);
    fill(ctx, 0x8a7a50);
  }
}

function palms(ctx) {
  const h = 260;
  for (const [x, height, lean, size] of [[58, 150, 26, 0.9], [106, 112, 34, 0.7], [352, 186, -30, 1.05], [606, 126, 22, 0.75], [648, 166, -22, 0.95]]) {
    wrap(ctx, () => distantPalm(ctx, x, h - 14, height, lean, size));
  }
  const bushes = [[30, 26], [78, 20], [120, 14], [330, 18], [378, 24], [412, 13], [600, 16], [638, 27], [682, 17], [214, 9], [500, 10], [790, 12]];
  for (const [x, r] of bushes) {
    wrap(ctx, () => crown(ctx, x, h - 16 - r * 0.25, r, 0x3f9078));
  }
  const y = (x) => 243 + wave([[2, 5, 2], [5, 3], [13, 1.2, 1]])(x);
  ridge(ctx, h, y, lin(ctx, 0, 234, 0, 260, [[0, 0xf4deaa], [1, 0xe4c184]]));
  scatter(ctx, createRng(3), 46, (r) => ({ x: r.int(0, W), n: r.int(3, 5), l: 8 + r.next() * 8 }), ({ x, n, l }) => {
    for (let k = 0; k < n; k++) leaf(ctx, x, y(x) + 3, l, -Math.PI / 2 + (k - (n - 1) / 2) * 0.45, 2.2, k % 2 ? 0x74a878 : 0x549672);
  });
}

function sand(ctx) {
  const w = 128;
  rect(ctx, 0, 0, w, 96, lin(ctx, 0, 0, 0, 96, [[0, 0xffe9ad], [0.12, C.sand], [0.6, C.sandDark], [1, 0xbd8a48]]));
  rect(ctx, 0, 0, w, 3, 0xfff6cc);
  const periodic = (fn) => { for (const dx of [-w, 0, w]) fn(dx); };
  const rng = createRng(21);
  for (let i = 0; i < 90; i++) {
    const x = rng.int(0, w);
    const y = rng.int(6, 92);
    const r = 0.6 + rng.next() * 1.3;
    const c = rng.pick([0xc9964c, 0xfff0bc, 0xd8aa60]);
    periodic((dx) => { ellipse(ctx, x + dx, y, r, r * 0.75); fill(ctx, rgb(c, 0.8)); });
  }
  for (const [y, ph] of [[16, 0], [34, 2.2], [58, 4]]) {
    ctx.beginPath();
    for (let x = -4; x <= w + 4; x += 4) ctx.lineTo(x, y + Math.sin((x / w) * TAU + ph) * 2.6);
    stroke(ctx, rgb(0xc58f45, 0.28), 2);
  }
  ctx.beginPath();
  ctx.moveTo(40, 58);
  ctx.arc(40, 55, 3.6, Math.PI * 0.95, Math.PI * 2.05);
  ctx.closePath();
  fill(ctx, rgb(0xfff6e8, 0.75));
}

// ---------- Abismo ----------
function mesa(ctx, x, top, half, base, color, strata) {
  const pts = [
    [x - half - 46, base], [x - half - 14, base - (base - top) * 0.34], [x - half - 6, top + 26], [x - half, top + 4], [x - half + 14, top],
    [x - 8, top + 5], [x + 12, top - 2], [x + half - 10, top + 2], [x + half + 2, top + 10], [x + half + 8, top + 40], [x + half + 22, base - (base - top) * 0.3], [x + half + 58, base]
  ];
  poly(ctx, pts);
  fill(ctx, lin(ctx, 0, top, 0, base, [[0, color], [1, mix(color, 0xf4908a, 0.45)]]));
  ctx.save();
  ctx.clip();
  poly(ctx, [[x + half * 0.35, top - 4], [x + half + 70, top - 4], [x + half + 70, base], [x + half * 0.6, base], [x + half * 0.5, top + 46]]);
  fill(ctx, rgb(0x2c2466, 0.18));
  for (let k = 0; k < strata.length; k++) rect(ctx, x - half - 60, top + strata[k], half * 2 + 130, 3, rgb(k % 2 ? 0xffc9a0 : 0x4a2f78, 0.22));
  for (let dx = -half + 14; dx < half; dx += 26) rect(ctx, x + dx, top + 4, 2, 30 + ((dx * 7) % 23 + 23) % 23, rgb(0x2c2466, 0.16));
  rect(ctx, x - half - 4, top - 3, half * 2 + 8, 7, rgb(0xffc4a4, 0.5));
  // Sol da esquerda: uma face clara dá volume à chapada.
  poly(ctx, [[x - half - 60, base], [x - half - 2, top - 4], [x - half + 16, top - 4], [x - half - 6, base]]);
  fill(ctx, rgb(0xffc4a4, 0.2));
  ctx.restore();
  // Mata baixa no topo quebra a linha reta.
  for (let dx = -half + 8, k = 0; dx < half - 4; dx += 11, k++) {
    ellipse(ctx, x + dx, top + 1 + (k % 3), 7 + (k % 2) * 3, 4 + (k % 3));
    fill(ctx, mix(color, 0x2f6f68, 0.55));
  }
}

function mountains(ctx) {
  const h = 220;
  for (const [x, top, half] of [[150, 74, 52], [420, 96, 40], [610, 66, 34], [800, 100, 58]]) wrap(ctx, () => mesa(ctx, x, top, half, h, 0x9a6cae, [20, 42, 74]));
  ridge(ctx, h, (x) => 150 + wave([[3, 14, 0.5], [8, 6, 1]])(x), rgb(0x9a62a0, 0.75));
  for (const [x, top, half] of [[36, 82, 46], [300, 34, 62], [532, 118, 34], [716, 46, 44]]) wrap(ctx, () => mesa(ctx, x, top, half, h, 0x6e4a96, [16, 36, 62, 100]));
  ridge(ctx, h, (x) => 172 + wave([[4, 12, 2], [11, 5], [23, 2]])(x), lin(ctx, 0, 160, 0, 220, [[0, 0x63478c], [1, 0x4c3a78]]));
}

function trunk(ctx, x, top, base, w, color) {
  poly(ctx, [[x - w / 2, top], [x + w / 2, top], [x + w * 0.62, base - 12], [x + w * 1.3, base], [x - w * 1.3, base], [x - w * 0.62, base - 12]]);
  fill(ctx, color);
}

function jungle(ctx) {
  const h = 260;
  // Fileira de trás: azulada.
  const back = (x) => 118 + wave([[5, 14, 1], [9, 8], [21, 4, 2]])(x);
  scatter(ctx, createRng(31), 34, (r, i) => ({ x: (i * W) / 34 + r.int(-10, 10), rr: 20 + r.next() * 16, dy: r.int(-4, 12) }), ({ x, rr, dy }) => crown(ctx, x, back(x) + dy, rr, 0x3c6a80));
  ridge(ctx, h, (x) => back(x) + 1, 0x3c6a80);
  // Emergentes: samaúmas de copa em guarda-chuva e açaizeiros finos.
  for (const [x, top, r] of [[118, 72, 46], [528, 58, 54]]) {
    wrap(ctx, () => {
      trunk(ctx, x, top, h, 7, 0x456c84);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, top + 34);
        ctx.quadraticCurveTo(x + s * r * 0.3, top + 16, x + s * r * 0.8, top + 8);
        stroke(ctx, 0x456c84, 3);
      }
      for (const [dx, dy, k] of [[-0.95, 8, 0.34], [-0.46, -1, 0.44], [0.08, -6, 0.5], [0.6, 0, 0.42], [1.02, 9, 0.3]]) crown(ctx, x + dx * r, top + dy, r * k, 0x44707e);
    });
  }
  for (const [x, top, lean] of [[288, 80, 10], [312, 98, 16], [690, 70, -12], [716, 100, -6], [812, 92, 8]]) {
    wrap(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(x - lean, h);
      ctx.quadraticCurveTo(x - lean, (h + top) / 2, x, top);
      stroke(ctx, 0x40677e, 3);
      for (const [a, l, d] of [[-2.9, 28, 14], [-2.2, 24, 4], [-1.4, 18, 0], [-0.8, 24, 4], [-0.2, 28, 14], [0.5, 20, 10], [2.6, 20, 10]]) frond(ctx, x, top, a, l, d, 0x44707e, 1.1);
    });
  }
  // Fileira do meio.
  const mid = (x) => 168 + wave([[4, 10, 2], [13, 7, 1]])(x);
  scatter(ctx, createRng(32), 30, (r, i) => ({ x: (i * W) / 30 + r.int(-8, 8), rr: 18 + r.next() * 15, dy: r.int(-6, 10) }), ({ x, rr, dy }) => crown(ctx, x, mid(x) + dy, rr, 0x235660));
  ridge(ctx, h, (x) => mid(x) + 14, lin(ctx, 0, 170, 0, 260, [[0, 0x235660], [1, 0x152e44]]));
  // Sub-bosque: folhas largas e samambaias.
  scatter(ctx, createRng(34), 30, (r, i) => ({ x: (i * W) / 30 + r.int(-12, 12), l: 24 + r.next() * 24, t: r.next() }), ({ x, l, t }) => {
    const color = t < 0.5 ? 0x163c48 : 0x1b4a4c;
    for (let k = -3; k <= 3; k++) leaf(ctx, x, h + 4, l * (1 - Math.abs(k) * 0.08), -Math.PI / 2 + k * 0.34, l * 0.17, k % 2 ? color : light(color, 0.06));
  });
}

function mist(ctx) {
  scatter(ctx, createRng(51), 26, (r, i) => ({ x: (i * W) / 26 + r.int(-20, 20), y: r.int(52, 82), rx: 60 + r.next() * 70, ry: 18 + r.next() * 18, a: 0.14 + r.next() * 0.14 }), ({ x, y, rx, ry, a }) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx / ry, 1);
    ellipse(ctx, 0, 0, ry);
    fill(ctx, rad(ctx, 0, 0, 0, ry, [[0, 0xf6b8d0, a * 1.35], [1, 0xf6b8d0, 0]]));
    ctx.restore();
  });
}

// ---------- Rio visto de cima ----------
function riverbank(ctx) {
  const H = 480;
  rect(ctx, 0, 0, W, H, lin(ctx, 0, 0, 0, H, [[0, 0x1a6f86], [0.5, 0x22879a], [1, 0x1a6f86]]));
  const rng = createRng(61);
  for (let i = 0; i < 90; i++) {
    const x = rng.int(0, W);
    const y = rng.int(50, 430);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 12, y - 3, x + 18 + rng.int(0, 16), y);
    stroke(ctx, rgb(0xbdf0ea, 0.14), 2);
  }
  // Margens laterais estreitas, para não invadir a grade (x>=30) nem o painel.
  for (const [x0, s] of [[0, 1], [W, -1]]) {
    for (const [off, color] of [[22, 0xdcc180], [17, 0x5a9a50]]) {
      ctx.beginPath();
      ctx.moveTo(x0 - s * 10, 30);
      for (let y = 30; y <= 454; y += 8) ctx.lineTo(x0 + s * (off + Math.sin(y * 0.045) * 4 + Math.sin(y * 0.11) * 2), y);
      ctx.lineTo(x0 - s * 10, 454);
      ctx.closePath();
      fill(ctx, color);
    }
    for (let y = 56; y < 430; y += 22 + rng.int(0, 10)) crown(ctx, x0 + s * rng.int(-8, 0), y, 14 + rng.int(0, 6), rng.pick([0x256b44, 0x1c5c40, 0x2f8250]));
  }
  const banks = [
    (x) => 58 + Math.sin(x * 0.017) * 11 + Math.sin(x * 0.051) * 5,
    (x) => 420 + Math.sin(x * 0.014 + 2) * 12 + Math.sin(x * 0.047) * 5
  ];
  banks.forEach((y, side) => {
    const edge = side ? H + 10 : -10;
    const dir = side ? -1 : 1;
    const band = (off, style) => {
      ctx.beginPath();
      ctx.moveTo(-10, edge);
      for (let x = -10; x <= W + 10; x += 6) ctx.lineTo(x, y(x) + off * dir);
      ctx.lineTo(W + 10, edge);
      ctx.closePath();
      fill(ctx, style);
    };
    band(16, rgb(0x7fd4c4, 0.35));
    band(7, 0xdcc180);
    band(0, 0x5a9a50);
    band(-10, 0x2f7a48);
  });
  // Copas vistas de cima.
  const greens = [0x1c5c40, 0x246f46, 0x2f8250, 0x1a5446];
  for (const [y0, spread] of [[2, 26], [476, 30]]) {
    for (let x = -10; x < W + 30; x += 30) crown(ctx, x + rng.int(-8, 8), y0 + rng.int(-10, spread - 10), 22 + rng.int(0, 10), rng.pick(greens));
  }
  for (const [x, y] of [[96, 34], [268, 24], [512, 40], [760, 28], [180, 448], [610, 452], [402, 462]]) {
    for (let k = 0; k < 7; k++) frond(ctx, x, y, (k * TAU) / 7 + 0.3, 30, 0, 0x4c9a4a, 0.8);
    ellipse(ctx, x, y, 4);
    fill(ctx, 0xb9d86a);
  }
  // Vitórias-régias e flores junto às margens.
  for (const [x, y, r, a] of [[58, 78, 13, 0.5], [404, 82, 11, 2], [826, 396, 15, 4], [398, 394, 12, 3.4], [612, 66, 9, 1], [40, 394, 12, 5.4], [700, 404, 9, 2.4]]) {
    ellipse(ctx, x + 3, y + 4, r);
    fill(ctx, rgb(0x0b3548, 0.35));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, a, a + TAU - 0.55);
    ctx.closePath();
    fill(ctx, 0x4aa35a);
    stroke(ctx, 0x8fd27a, 1.6);
  }
  for (const [x, y] of [[120, 62], [642, 426], [330, 438], [780, 56]]) {
    for (let k = 0; k < 5; k++) leaf(ctx, x, y, 8, (k * TAU) / 5, 3.4, 0xff9ac4);
    ellipse(ctx, x, y, 2.4);
    fill(ctx, C.gold);
  }
}

// ---------- Cidade do Ouro ----------
const GOLD_FAR = [0xf6cf8a, 0xdc9f76];
const GOLD_NEAR = [0xffd655, 0xd58a16];

function pyramid(ctx, x, base, width, tiers, tierH, [hi, lo]) {
  let y = base;
  for (let t = 0; t < tiers; t++) {
    const w = width * (1 - (t / (tiers + 0.6)));
    rect(ctx, x - w / 2, y - tierH, w, tierH, lin(ctx, x - w / 2, 0, x + w / 2, 0, [[0, hi], [0.55, mix(hi, lo, 0.4)], [1, lo]]));
    rect(ctx, x - w / 2 - 3, y - tierH, w + 6, 4, light(hi, 0.45));
    rect(ctx, x - w / 2, y - tierH + 4, w, 2, rgb(0x7a3d10, 0.35));
    for (let dx = -w / 2 + 10; dx < w / 2 - 10; dx += 17) rect(ctx, x + dx, y - tierH * 0.62, 5, tierH * 0.34, rgb(0x8a4a12, 0.4));
    y -= tierH;
  }
  // Escadaria central.
  const sw = width * 0.13;
  poly(ctx, [[x - sw, base], [x - sw * 0.45, y], [x + sw * 0.45, y], [x + sw, base]]);
  fill(ctx, light(hi, 0.22));
  for (let k = base - 5; k > y; k -= 6) rect(ctx, x - sw * (0.45 + 0.55 * ((k - y) / (base - y))), k, sw * 2 * (0.45 + 0.55 * ((k - y) / (base - y))), 1.4, rgb(0x8a4a12, 0.35));
  // Templo no topo.
  const tw = width * 0.22;
  rect(ctx, x - tw / 2, y - tierH * 0.9, tw, tierH * 0.9, lin(ctx, x - tw / 2, 0, x + tw / 2, 0, [[0, hi], [1, lo]]));
  rect(ctx, x - tw * 0.16, y - tierH * 0.6, tw * 0.32, tierH * 0.6, 0x7a3d10);
  poly(ctx, [[x - tw * 0.7, y - tierH * 0.9], [x, y - tierH * 1.6], [x + tw * 0.7, y - tierH * 0.9]]);
  fill(ctx, light(hi, 0.3));
  ellipse(ctx, x, y - tierH * 1.75, 4);
  fill(ctx, 0xfff3b0);
}

function house(ctx, x, base, w, h, [hi, lo], dome) {
  rect(ctx, x - w / 2, base - h, w, h, lin(ctx, x - w / 2, 0, x + w / 2, 0, [[0, hi], [1, lo]]));
  if (dome) {
    ctx.beginPath();
    ctx.ellipse(x, base - h, w / 2 + 2, w * 0.45, 0, Math.PI, TAU);
    fill(ctx, light(hi, 0.18));
    rect(ctx, x - 1.5, base - h - w * 0.45 - 8, 3, 9, hi);
    ellipse(ctx, x, base - h - w * 0.45 - 9, 3.2);
    fill(ctx, 0xfff3b0);
  } else {
    poly(ctx, [[x - w / 2 - 6, base - h], [x, base - h - w * 0.5], [x + w / 2 + 6, base - h]]);
    fill(ctx, mix(lo, 0xb4481e, 0.4));
  }
  rect(ctx, x - w / 2 - 3, base - h, w + 6, 4, light(hi, 0.45));
  for (let dx = -w / 2 + 7; dx < w / 2 - 8; dx += 14) {
    ctx.beginPath();
    ctx.roundRect(x + dx, base - h + 12, 6, 10, [3, 3, 0, 0]);
    fill(ctx, 0xfff6c0);
  }
  ctx.beginPath();
  ctx.roundRect(x - 5, base - 14, 10, 14, [5, 5, 0, 0]);
  fill(ctx, 0x8a4a12);
}

function city(ctx) {
  const h = 300;
  wrap(ctx, () => glow(ctx, 427, 190, 185, 0xffe9a0, 0.45));
  for (const [x, w, n] of [[90, 150, 4], [318, 110, 3], [560, 160, 4], [770, 100, 3]]) wrap(ctx, () => pyramid(ctx, x, 236, w, n, 24, GOLD_FAR));
  for (const [x, w, hh, d] of [[10, 36, 56, 1], [196, 40, 66, 0], [248, 30, 88, 1], [450, 44, 60, 1], [672, 38, 76, 0], [712, 28, 52, 1]]) wrap(ctx, () => house(ctx, x, 238, w, hh, GOLD_FAR, d));
  wrap(ctx, () => pyramid(ctx, 427, 262, 250, 5, 32, GOLD_NEAR));
  for (const [x, w, n] of [[130, 140, 3], [724, 150, 3]]) wrap(ctx, () => pyramid(ctx, x, 266, w, n, 28, GOLD_NEAR));
  for (const [x, w, hh, d] of [[34, 52, 48, 0], [240, 46, 58, 1], [292, 36, 40, 0], [566, 36, 42, 0], [616, 50, 62, 1], [830, 44, 54, 1]]) wrap(ctx, () => house(ctx, x, 266, w, hh, GOLD_NEAR, d));
  const y = (x) => 262 + wave([[6, 4], [14, 3, 1]])(x);
  scatter(ctx, createRng(71), 56, (r, i) => ({ x: (i * W) / 56 + r.int(-6, 6), rr: 9 + r.next() * 11 }), ({ x, rr }) => crown(ctx, x, y(x) + 6, rr, 0x2f7a5a));
  ridge(ctx, h, (x) => y(x) + 10, lin(ctx, 0, 270, 0, 300, [[0, 0x2f7a5a], [1, 0x1d4f48]]));
  for (const [x, yy] of [[82, 168], [328, 180], [427, 58], [604, 150], [760, 188]]) {
    poly(ctx, [[x, yy - 8], [x + 2, yy - 2], [x + 8, yy], [x + 2, yy + 2], [x, yy + 8], [x - 2, yy + 2], [x - 8, yy], [x - 2, yy - 2]]);
    fill(ctx, 0xffffff);
  }
}

// ---------- Templo ----------
function fret(ctx, x, y, s, color) {
  const cx = x + s / 2;
  const cy = y + s / 2;
  const u = s / 6;
  poly(ctx, [[-1, -3], [1, -3], [1, -2], [2, -2], [2, -1], [3, -1], [3, 1], [2, 1], [2, 2], [1, 2], [1, 3], [-1, 3], [-1, 2], [-2, 2], [-2, 1], [-3, 1], [-3, -1], [-2, -1], [-2, -2], [-1, -2]].map(([dx, dy]) => [cx + dx * u, cy + dy * u]));
  stroke(ctx, color, 2);
  rect(ctx, cx - u, cy - u, u * 2, u * 2, color);
}

function torch(ctx, x, y) {
  glow(ctx, x, y - 6, 92, 0xffa04a, 0.42);
  poly(ctx, [[x - 5, y + 6], [x + 5, y + 6], [x + 3, y + 34], [x - 3, y + 34]]);
  fill(ctx, 0x4a2a1c);
  rect(ctx, x - 9, y + 3, 18, 6, C.goldDark);
  for (const [s, c] of [[1, 0xff6b3a], [0.68, 0xffb02e], [0.38, 0xfff1a0]]) {
    ctx.beginPath();
    ctx.moveTo(x - 9 * s, y + 3);
    ctx.bezierCurveTo(x - 13 * s, y - 10 * s, x - 1, y - 14 * s, x + 2 * s, y - 27 * s);
    ctx.bezierCurveTo(x + 4 * s, y - 14 * s, x + 14 * s, y - 8 * s, x + 9 * s, y + 3);
    ctx.closePath();
    fill(ctx, c);
  }
}

function vine(ctx, x, y, len, seed) {
  const rng = createRng(seed);
  const pts = [];
  for (let k = 0; k <= len; k += 10) pts.push([x + Math.sin(k * 0.06 + seed) * 5, y + k]);
  poly(ctx, pts, false);
  stroke(ctx, 0x1d4a44, 2.5);
  for (const [px, py] of pts.slice(1)) leaf(ctx, px, py, 8 + rng.next() * 5, rng.next() < 0.5 ? 0.5 : 2.6, 4, rng.pick([0x2b6a52, 0x20564a, 0x35795a]));
}

function temple(ctx) {
  // Muro com coroa escalonada; acima dela e nas janelas o céu aparece.
  const top = (x) => {
    const d = Math.abs(x - 427);
    if (d < 70) return 70;
    if (d < 130) return 84;
    if (d < 190) return 98;
    return 112;
  };
  const wall = () => {
    ctx.beginPath();
    ctx.moveTo(0, 480);
    ctx.lineTo(0, top(0));
    for (const x of [237, 297, 357, 497, 557, 617]) {
      ctx.lineTo(x, top(x - 1));
      ctx.lineTo(x, top(x + 1));
    }
    ctx.lineTo(W, top(W));
    ctx.lineTo(W, 480);
    ctx.closePath();
  };
  wall();
  fill(ctx, lin(ctx, 0, 70, 0, 420, [[0, 0x453a6e], [0.5, 0x3a315f], [1, 0x2c2650]]));
  ctx.save();
  ctx.clip();
  const rng = createRng(81);
  for (let row = 0, y = 70; y < 420; row++, y += 34) {
    for (let x = -(row % 2) * 36; x < W; x += 72) {
      ctx.beginPath();
      ctx.roundRect(x + 1.5, y + 1.5, 69, 31, 4);
      fill(ctx, rgb(rng.pick([0x6a5c9a, 0x231d44, 0x56508a]), 0.1 + rng.next() * 0.08));
      rect(ctx, x + 4, y + 2, 62, 1.5, rgb(0xb3a6e0, 0.1));
    }
    rect(ctx, 0, y, W, 1.5, rgb(0x171230, 0.3));
  }
  // Sombra suave no centro mantém o contraste das peças.
  rect(ctx, 0, 0, W, 480, rad(ctx, 427, 250, 120, 520, [[0, 0x2a2350, 0.25], [1, 0x14102e, 0.5]]));
  ctx.restore();
  // Janelas em degraus: recorte transparente.
  for (const x of [128, 726]) {
    const open = () => poly(ctx, [[x - 28, 210], [x - 28, 168], [x - 18, 168], [x - 18, 154], [x - 8, 154], [x - 8, 142], [x + 8, 142], [x + 8, 154], [x + 18, 154], [x + 18, 168], [x + 28, 168], [x + 28, 210]]);
    open();
    stroke(ctx, rgb(0x8d7fc0, 0.7), 9);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    open();
    fill(ctx, '#000');
    ctx.restore();
    rect(ctx, x - 36, 210, 72, 7, 0x6a5c9a);
    rect(ctx, x - 36, 217, 72, 4, 0x221c42);
  }
  // Cornija: um trecho por degrau, com os limites exatos.
  const edges = [0, 237, 297, 357, 497, 557, 617, W];
  for (let k = 0; k < edges.length - 1; k++) {
    const x = edges[k];
    const w = edges[k + 1] - x;
    const y = top(x + 1);
    rect(ctx, x, y, w, 9, 0x72649f);
    rect(ctx, x, y, w, 2.5, 0xa596cf);
    rect(ctx, x, y + 9, w, 3, rgb(0x171230, 0.5));
  }
  for (let x = 62; x < W - 70; x += 40) {
    const overWindow = [128, 726].some((wx) => Math.abs(x + 9 - wx) < 48);
    if (!overWindow && top(x - 2) === top(x + 20)) fret(ctx, x, top(x + 9) + 16, 18, rgb(C.gold, 0.22));
  }
  // Colunas laterais.
  for (const x of [0, W - 46]) {
    rect(ctx, x, 62, 46, 358, lin(ctx, x, 0, x + 46, 0, [[0, 0x6c5e9c], [0.5, 0x4a3f78], [1, 0x2b2450]]));
    for (const y of [62, 392]) {
      rect(ctx, x - 4, y, 54, 16, 0x7a6ba8);
      rect(ctx, x - 4, y, 54, 4, 0xab9cd4);
    }
    for (let y = 100; y < 380; y += 54) fret(ctx, x + 11, y, 24, rgb(C.gold, 0.4));
  }
  torch(ctx, 62, 300);
  torch(ctx, W - 62, 300);
  // Piso.
  rect(ctx, 0, 420, W, 60, lin(ctx, 0, 420, 0, 480, [[0, 0x5a4d86], [1, 0x221c40]]));
  rect(ctx, 0, 420, W, 3, 0x9a8cc4);
  for (let x = -40; x < W + 40; x += 82) {
    ctx.beginPath();
    ctx.moveTo(x + 20, 423);
    ctx.lineTo(x - (427 - x) * 0.12 + 20, 480);
    stroke(ctx, rgb(0x171230, 0.45), 2);
  }
  rect(ctx, 0, 447, W, 2, rgb(0x171230, 0.4));
  for (const [x, len, seed] of [[30, 150, 1], [88, 66, 2], [196, 42, 3], [664, 36, 4], [790, 90, 5], [836, 170, 6]]) vine(ctx, x, x > 50 && x < 804 ? 112 : 66, len, seed);
}

// ---------- Mapa ----------
function mapBg(ctx) {
  const H = 480;
  const INK = 0x7a4a2a;
  rect(ctx, 0, 0, W, H, lin(ctx, 0, 0, W, H, [[0, 0xfff0c8], [0.5, 0xf8e2ac], [1, 0xecc98a]]));
  const rng = createRng(91);
  for (let i = 0; i < 90; i++) {
    const x = rng.int(0, W);
    const y = rng.int(0, H);
    const r = 14 + rng.int(0, 46);
    ellipse(ctx, x, y, r);
    fill(ctx, rad(ctx, x, y, 0, r, [[0, rng.next() < 0.5 ? 0xc99a55 : 0xffffff, 0.13], [1, 0xc99a55, 0]]));
  }
  // Grande rio: nasce perto da cidade, passa pelo nó (520,300) e deságua na costa.
  const river = () => {
    ctx.beginPath();
    ctx.moveTo(854, 188);
    ctx.bezierCurveTo(760, 250, 640, 236, 578, 282);
    ctx.bezierCurveTo(520, 326, 470, 300, 420, 350);
    ctx.bezierCurveTo(372, 402, 270, 370, 190, 460);
  };
  for (const [w, c] of [[25, INK], [20, 0x74c4cc], [7, 0x9fdbd6]]) {
    river();
    stroke(ctx, c, w);
  }
  // Mar no canto inferior esquerdo, com a foz.
  const coast = [[0, 222], [46, 250], [70, 292], [66, 334], [100, 372], [172, 386], [224, 420], [306, 432], [352, 480]];
  const coastPath = () => {
    ctx.beginPath();
    ctx.moveTo(...coast[0]);
    for (let i = 1; i < coast.length - 1; i++) ctx.quadraticCurveTo(...coast[i], (coast[i][0] + coast[i + 1][0]) / 2, (coast[i][1] + coast[i + 1][1]) / 2);
    ctx.lineTo(...coast.at(-1));
  };
  coastPath();
  ctx.lineTo(0, H);
  ctx.closePath();
  fill(ctx, lin(ctx, 0, 250, 200, 480, [[0, 0x9fdbd6], [1, 0x5db8c4]]));
  for (const [w, a] of [[30, 0.25], [15, 0.35]]) {
    coastPath();
    stroke(ctx, rgb(0xf2ffff, a), w);
  }
  coastPath();
  stroke(ctx, INK, 2.5);
  for (const [x, y] of [[24, 318], [30, 388], [86, 414], [196, 456], [262, 462], [38, 452]]) {
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.quadraticCurveTo(x - 6, y - 7, x, y);
    ctx.quadraticCurveTo(x + 6, y - 7, x + 12, y);
    stroke(ctx, rgb(0xffffff, 0.9), 2.2);
  }
  // Mata.
  const tree = (x, y, s) => {
    rect(ctx, x - 1.5 * s, y, 3 * s, 7 * s, INK);
    for (const [dx, dy, r] of [[-5, -1, 6], [5, -1, 6], [0, -7, 7.5]]) {
      ellipse(ctx, x + dx * s, y + dy * s, r * s);
      fill(ctx, 0x6fa660);
    }
    ellipse(ctx, x - 2 * s, y - 9 * s, 3.4 * s);
    fill(ctx, 0x9cc878);
  };
  const clumps = [[430, 110], [500, 96], [466, 136], [252, 300], [296, 326], [236, 338], [612, 366], [668, 384], [640, 414], [720, 366], [430, 222], [462, 204], [770, 300], [810, 330], [590, 120], [566, 148], [380, 430], [440, 438], [90, 150], [128, 128], [60, 172], [176, 150], [812, 250]];
  for (const [x, y] of clumps.sort((a, b) => a[1] - b[1])) {
    tree(x, y, 0.95 + rng.next() * 0.35);
    tree(x + 17, y + 7, 0.7 + rng.next() * 0.2);
  }
  for (const [x, y] of [[250, 100], [384, 62], [560, 204], [214, 186], [556, 404], [704, 340], [352, 306], [96, 232], [660, 66]]) {
    ctx.beginPath();
    ctx.moveTo(x - 17, y);
    ctx.quadraticCurveTo(x - 3, y - 24, x + 17, y);
    fill(ctx, rgb(0xc9a05c, 0.45));
    stroke(ctx, rgb(INK, 0.55), 1.8);
    for (const dx of [-24, 22]) {
      poly(ctx, [[x + dx - 4, y + 4], [x + dx - 2, y - 1], [x + dx, y + 3], [x + dx + 2, y - 2], [x + dx + 4, y + 4]], false);
      stroke(ctx, rgb(0x5c8a48, 0.8), 1.5);
    }
  }
  // Abismo (330,200): fenda entre chapadas.
  poly(ctx, [[262, 232], [286, 214], [300, 232], [326, 226], [352, 238], [378, 218], [402, 190], [390, 222], [368, 248], [340, 258], [318, 246], [292, 254]]);
  fill(ctx, lin(ctx, 0, 190, 0, 258, [[0, 0x8a5a3a], [1, 0x3a2440]]));
  stroke(ctx, INK, 2.5);
  for (const [x, y, w, h] of [[300, 164, 20, 34], [360, 160, 18, 30], [392, 182, 28, 48], [268, 196, 26, 46]]) {
    poly(ctx, [[x - w, y], [x - w * 0.7, y - h], [x + w * 0.6, y - h - 3], [x + w, y]]);
    fill(ctx, 0xc98a62);
    stroke(ctx, INK, 2.2);
    poly(ctx, [[x + w * 0.1, y - h - 1], [x + w * 0.6, y - h - 3], [x + w, y], [x + w * 0.25, y]]);
    fill(ctx, rgb(0x6b3b24, 0.35));
    rect(ctx, x - w * 0.72, y - h - 4, w * 1.3, 5, 0x7fae5a);
  }
  // Praia (150,330): areia, palmeira e caravela no mar.
  ellipse(ctx, 140, 350, 58, 22, -0.1);
  fill(ctx, rgb(0xf3c96a, 0.75));
  const mapPalm = (x, y) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 2, y - 24, x + 8, y - 40);
    stroke(ctx, INK, 4);
    for (const a of [-2.9, -2.2, -1.2, -0.3, 0.4]) frond(ctx, x + 8, y - 40, a, 20, 7, 0x4c8a48, 1.1);
  };
  mapPalm(186, 376);
  mapPalm(108, 318);
  ctx.save();
  ctx.translate(54, 366);
  poly(ctx, [[-22, 0], [24, -2], [15, 13], [-15, 13]]);
  fill(ctx, 0xa0643a);
  stroke(ctx, INK, 2);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -34);
  stroke(ctx, INK, 2.5);
  ctx.beginPath();
  ctx.moveTo(2, -32);
  ctx.quadraticCurveTo(22, -24, 3, -6);
  ctx.closePath();
  fill(ctx, 0xfffaf0);
  stroke(ctx, INK, 1.8);
  poly(ctx, [[0, -34], [-12, -30], [0, -27]]);
  fill(ctx, C.coral);
  ctx.restore();
  // Templo (690,170): escadaria atrás do nó.
  for (const [w, y] of [[108, 196], [86, 180], [64, 164], [44, 148], [26, 132]]) {
    rect(ctx, 690 - w / 2, y, w, 16, 0xb7a0c8);
    ctx.strokeStyle = rgb(INK);
    ctx.lineWidth = 2;
    ctx.strokeRect(690 - w / 2, y, w, 16);
    rect(ctx, 690 - w / 2 + 2, y + 2, w - 4, 3, rgb(0xffffff, 0.45));
  }
  // Cidade do ouro (780,110).
  glow(ctx, 780, 100, 92, 0xffd23a, 0.75);
  pyramid(ctx, 780, 132, 74, 3, 15, GOLD_NEAR);
  house(ctx, 733, 130, 20, 22, GOLD_NEAR, true);
  house(ctx, 825, 130, 22, 28, GOLD_NEAR, true);
  for (let k = 0; k < 7; k++) {
    const a = Math.PI + (k + 0.5) * (Math.PI / 7);
    ctx.beginPath();
    ctx.moveTo(780 + Math.cos(a) * 58, 100 + Math.sin(a) * 58);
    ctx.lineTo(780 + Math.cos(a) * 72, 100 + Math.sin(a) * 72);
    stroke(ctx, C.goldDark, 3);
  }
  // Trilha tracejada pelos nós.
  ctx.save();
  ctx.setLineDash([9, 9]);
  ctx.beginPath();
  ctx.moveTo(150, 330);
  ctx.bezierCurveTo(230, 320, 240, 210, 330, 200);
  ctx.bezierCurveTo(430, 190, 420, 300, 520, 300);
  ctx.bezierCurveTo(630, 300, 590, 180, 690, 170);
  ctx.bezierCurveTo(740, 165, 746, 140, 768, 132);
  stroke(ctx, rgb(0xfff7de, 0.9), 8);
  stroke(ctx, C.bad, 4);
  ctx.restore();
  // Rosa dos ventos.
  ctx.save();
  ctx.translate(774, 408);
  ellipse(ctx, 0, 0, 34);
  stroke(ctx, INK, 2);
  ellipse(ctx, 0, 0, 27);
  stroke(ctx, rgb(INK, 0.5), 1);
  for (let k = 0; k < 8; k++) {
    ctx.save();
    ctx.rotate((k * TAU) / 8);
    const l = k % 2 ? 26 : 46;
    poly(ctx, [[0, -l], [7, -7], [0, 0]]);
    fill(ctx, k % 2 ? 0xc98a52 : C.bad);
    poly(ctx, [[0, -l], [-7, -7], [0, 0]]);
    fill(ctx, 0xfff4d6);
    poly(ctx, [[0, -l], [7, -7], [0, 0], [-7, -7]]);
    stroke(ctx, INK, 1.2);
    ctx.restore();
  }
  ellipse(ctx, 0, 0, 4);
  fill(ctx, C.gold);
  stroke(ctx, INK, 1.5);
  ctx.restore();
  // Boto saltando na foz.
  ctx.beginPath();
  ctx.moveTo(122, 446);
  ctx.quadraticCurveTo(142, 408, 176, 430);
  ctx.lineTo(188, 420);
  ctx.lineTo(186, 442);
  ctx.quadraticCurveTo(178, 436, 170, 438);
  ctx.quadraticCurveTo(148, 428, 134, 446);
  ctx.closePath();
  fill(ctx, 0xf29ab4);
  stroke(ctx, INK, 2);
  poly(ctx, [[146, 424], [158, 410], [161, 424]]);
  fill(ctx, 0xf29ab4);
  stroke(ctx, INK, 2);
  ellipse(ctx, 133, 437, 1.8);
  fill(ctx, INK);
  // Bordas queimadas e moldura dupla.
  rect(ctx, 0, 0, W, H, rad(ctx, 427, 240, 260, 540, [[0, 0x8a5a24, 0], [1, 0x8a5a24, 0.38]]));
  ctx.strokeStyle = rgb(INK);
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.lineWidth = 1;
  ctx.strokeRect(16, 16, W - 32, H - 32);
}

// ---------- Convés ----------
function plank(ctx, x, y, w, h, color) {
  rect(ctx, x, y, w, h, color);
  rect(ctx, x, y, w, 2, light(color, 0.25));
  rect(ctx, x, y + h - 2, w, 2, dark(color, 0.45));
}

function rope(ctx, x0, y0, x1, y1, width = 3.5, sag = 0) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1);
  stroke(ctx, 0x5a3a2a, width);
  stroke(ctx, 0xd8b378, width * 0.45);
}

function barrel(ctx, x, base) {
  ctx.beginPath();
  ctx.moveTo(x - 22, base - 56);
  ctx.quadraticCurveTo(x - 33, base - 28, x - 22, base);
  ctx.lineTo(x + 22, base);
  ctx.quadraticCurveTo(x + 33, base - 28, x + 22, base - 56);
  ctx.closePath();
  inked(ctx, lin(ctx, x - 28, 0, x + 28, 0, [[0, 0xc07c46], [0.5, C.wood], [1, C.woodDark]]), 2);
  for (const y of [base - 45, base - 14]) {
    ctx.beginPath();
    ctx.moveTo(x - 27, y);
    ctx.quadraticCurveTo(x, y + 4, x + 27, y);
    stroke(ctx, 0x4a4660, 5);
  }
  ellipse(ctx, x, base - 56, 22, 6);
  inked(ctx, 0xd29458, 1.5);
}

function deck(ctx) {
  // Mastro e vela à direita; o alto e o centro ficam livres para céu e botões.
  rect(ctx, 752, 0, 30, 420, lin(ctx, 752, 0, 782, 0, [[0, 0xb9743f], [0.45, C.wood], [1, 0x4e2b1c]]));
  for (const y of [62, 250, 330]) {
    rect(ctx, 749, y, 36, 9, C.woodDark);
    rect(ctx, 749, y, 36, 2.5, C.goldDark);
  }
  for (const x of [640, 690, 734]) rope(ctx, 766, 12, x - 26, 362, 3.5);
  ctx.beginPath();
  ctx.moveTo(690, 78);
  ctx.lineTo(854, 66);
  ctx.quadraticCurveTo(828, 150, 854, 222);
  ctx.quadraticCurveTo(760, 252, 700, 214);
  ctx.quadraticCurveTo(728, 144, 690, 78);
  ctx.closePath();
  inked(ctx, lin(ctx, 690, 66, 854, 240, [[0, 0xfffaf0], [0.55, C.paper], [1, 0xd9bd8c]]), 2);
  ctx.save();
  ctx.clip();
  for (let x = 716; x < 880; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x, 62);
    ctx.quadraticCurveTo(x - 16, 150, x + 4, 250);
    stroke(ctx, rgb(0xb58f5c, 0.35), 2);
  }
  // Emblema do sol.
  for (let k = 0; k < 10; k++) leaf(ctx, 776 + Math.cos((k * TAU) / 10) * 17, 146 + Math.sin((k * TAU) / 10) * 17, 14, (k * TAU) / 10, 5, C.goldDark);
  ellipse(ctx, 776, 146, 16);
  fill(ctx, C.gold);
  ctx.restore();
  rect(ctx, 678, 66, 176, 11, C.woodDark);
  rect(ctx, 678, 66, 176, 3, 0xb9743f);
  // Ovéns à esquerda, com enfrechates.
  for (const x of [58, 100, 142]) rope(ctx, -6, 30, x, 372, 4);
  for (let t = 0.3; t < 0.96; t += 0.11) rope(ctx, -6 + 64 * t, 30 + 342 * t, -6 + 148 * t, 30 + 342 * t, 2.5, 6);
  // Bandeirolas.
  rope(ctx, 752, 24, 470, -8, 2, 30);
  for (let k = 0; k < 5; k++) {
    const t = 0.16 + k * 0.17;
    const x = 752 + (470 - 752) * t;
    const y = (1 - t) * (1 - t) * 24 + 2 * (1 - t) * t * 38 - t * t * 8;
    poly(ctx, [[x - 9, y], [x + 9, y - 1], [x, y + 18]]);
    inked(ctx, [C.coral, C.gold, C.leafLight, C.sky, C.berry][k], 1.2);
  }
  // Amurada.
  for (let x = 14; x < W; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x - 5, 376);
    ctx.bezierCurveTo(x - 4, 386, x - 11, 392, x - 6, 410);
    ctx.lineTo(x + 6, 410);
    ctx.bezierCurveTo(x + 11, 392, x + 4, 386, x + 5, 376);
    ctx.closePath();
    inked(ctx, lin(ctx, x - 9, 0, x + 9, 0, [[0, 0xc58650], [1, C.woodDark]]), 1.5);
  }
  plank(ctx, 0, 362, W, 16, 0xab6c3c);
  rect(ctx, 0, 360, W, 2, C.ink);
  rect(ctx, 0, 378, W, 2, rgb(C.ink, 0.6));
  plank(ctx, 0, 408, W, 12, C.woodDark);
  // Assoalho em perspectiva.
  const rng = createRng(95);
  for (let y = 420, h = 11; y < 480; y += h, h += 4) {
    let x = -rng.int(0, 90);
    while (x < W) {
      const w = 110 + rng.int(0, 90);
      plank(ctx, x, y, w - 2, h, rng.pick([0xb07040, 0xa86838, 0xbb7b48]));
      rect(ctx, x + w - 2, y, 2, h, C.woodDark);
      for (const dx of [6, w - 10]) {
        ellipse(ctx, x + dx, y + h / 2, 1.6);
        fill(ctx, 0x4e2b1c);
      }
      x += w;
    }
  }
  rect(ctx, 0, 420, W, 14, lin(ctx, 0, 420, 0, 434, [[0, C.ink, 0.35], [1, C.ink, 0]]));
  barrel(ctx, 812, 428);
  barrel(ctx, 40, 428);
  // Rolo de corda.
  for (let k = 0; k < 4; k++) {
    ellipse(ctx, 104, 430 - k * 5, 26 - k * 2, 9 - k);
    stroke(ctx, 0x5a3a2a, 6);
    stroke(ctx, 0xd8b378, 3);
  }
}

const LAYERS = [
  ['sky-day', 854, 480, skyDay], ['sky-dusk', 854, 480, skyDusk], ['sky-night', 854, 480, skyNight], ['clouds', 854, 140, clouds],
  ['hills', 854, 160, hills], ['sea-far', 854, 120, seaFar], ['wave', 214, 40, crest], ['palms', 854, 260, palms], ['sand', 128, 96, sand],
  ['mountains', 854, 220, mountains], ['jungle', 854, 260, jungle], ['mist', 854, 120, mist], ['riverbank', 854, 480, riverbank],
  ['city', 854, 300, city], ['temple', 854, 480, temple], ['map-bg', 854, 480, mapBg], ['deck', 854, 480, deck]
];

export function bakeScenery(scene) {
  for (const [key, w, h, draw] of LAYERS) bake(scene, key, w, h, 1, draw);
}
