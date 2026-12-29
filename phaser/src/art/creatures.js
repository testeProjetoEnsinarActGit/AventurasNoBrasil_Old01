// Criaturas da mata, mais o "pincel" vetorial que characters.js também usa (design.md §7).
// Desenha em Canvas 2D sobre uma CanvasTexture: recorte, curvas e pontas redondas.
// Luz do alto à esquerda; o contorno externo ink sai da silhueta unida de cada quadro.
import { applyFrames, texScale } from './bake.js';
import { C, css } from '../constants.js';

export const INK = css(C.ink);
const TAU = Math.PI * 2;

// ---------- Folha de quadros ----------
function layer(w, h, S) {
  const canvas = document.createElement('canvas');
  canvas.width = w * S;
  canvas.height = h * S;
  const c = canvas.getContext('2d');
  c.scale(S, S);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  return c;
}

/**
 * draw(c, i): formas que recebem o contorno externo.
 * under / over (c, i): brilhos, água e efeitos sem contorno, atrás ou na frente.
 */
export function sheet(scene, key, w, h, frames, { draw, under, over, line = 2.6 }) {
  if (scene.textures.exists(key)) return;
  const S = texScale(scene);
  const texture = scene.textures.createCanvas(key, w * frames * S, h * S);
  const out = texture.getContext();
  for (let i = 0; i < frames; i++) {
    const body = layer(w, h, S);
    draw(body, i);
    const silhouette = layer(w, h, S);
    silhouette.setTransform(1, 0, 0, 1, 0, 0);
    silhouette.drawImage(body.canvas, 0, 0);
    silhouette.globalCompositeOperation = 'source-in';
    silhouette.fillStyle = INK;
    silhouette.fillRect(0, 0, w * S, h * S);

    out.save();
    out.beginPath();
    out.rect(i * w * S, 0, w * S, h * S);
    out.clip();
    const x = i * w * S;
    const extra = (fn) => {
      if (!fn) return;
      const c = layer(w, h, S);
      fn(c, i);
      out.drawImage(c.canvas, x, 0);
    };
    extra(under);
    if (line) {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * TAU;
        out.drawImage(silhouette.canvas, x + Math.cos(a) * line * S, Math.sin(a) * line * S);
      }
    }
    out.drawImage(body.canvas, x, 0);
    extra(over);
    out.restore();
  }
  texture.refresh();
  applyFrames(scene, key, w, h, frames, S);
}

// ---------- Formas (Path2D) ----------
export const path = (d) => new Path2D(d);

export function ell(x, y, rx, ry = rx, rot = 0) {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, TAU);
  return p;
}

/** Curva fechada e suave pelos pontos (Catmull-Rom). */
export function blob(pts, tension = 1) {
  const p = new Path2D();
  const n = pts.length;
  const at = (i) => pts[(i + n) % n];
  const k = tension / 6;
  p.moveTo(...pts[0]);
  for (let i = 0; i < n; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    p.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]);
  }
  p.closePath();
  return p;
}

export function poly(pts) {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

/** Tubo com pontas redondas e espessura variável: membros, cabos, caudas. */
export function tube(pts, radii) {
  const p = new Path2D();
  const r = (i) => (Array.isArray(radii) ? radii[i] : radii);
  pts.forEach(([x, y], i) => {
    p.moveTo(x + r(i), y);
    p.arc(x, y, r(i), 0, TAU);
    if (!i) return;
    const [px, py] = pts[i - 1];
    const len = Math.hypot(x - px, y - py) || 1;
    const nx = -(y - py) / len;
    const ny = (x - px) / len;
    // mesma orientação dos círculos, para a união não abrir buraco
    p.moveTo(px - nx * r(i - 1), py - ny * r(i - 1));
    p.lineTo(x - nx * r(i), y - ny * r(i));
    p.lineTo(x + nx * r(i), y + ny * r(i));
    p.lineTo(px + nx * r(i - 1), py + ny * r(i - 1));
    p.closePath();
  });
  return p;
}

export function join(...paths) {
  const p = new Path2D();
  paths.forEach((q) => p.addPath(q));
  return p;
}

/** Forma pintada: linha fina ink, cor base, sombra embaixo à direita e brilho no alto à esquerda. */
export function part(c, p, fill, { shade, hi = 0.28, line = 1.1, sx = 2.2, sy = 2.6 } = {}) {
  if (line) {
    c.strokeStyle = INK;
    c.lineWidth = line * 2;
    c.stroke(p);
  }
  c.fillStyle = fill;
  c.fill(p);
  if (!shade) return;
  c.save();
  c.clip(p);
  c.fillStyle = shade;
  c.fill(p);
  c.translate(-sx, -sy);
  c.fillStyle = fill;
  c.fill(p);
  c.restore();
  if (hi) {
    c.save();
    c.clip(p);
    c.translate(sx * 0.7, sy * 0.7);
    c.strokeStyle = `rgba(255,255,255,${hi})`;
    c.lineWidth = 1.6;
    c.stroke(p);
    c.restore();
  }
}

export function stroke(c, d, color = INK, width = 1.3) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(typeof d === 'string' ? path(d) : d);
}

export function dot(c, x, y, r, color) {
  c.fillStyle = color;
  c.fill(ell(x, y, r));
}

export function glow(c, x, y, r, color, alpha = 0.8) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  const hex = (a) => color + Math.round(a * 255).toString(16).padStart(2, '0');
  g.addColorStop(0, hex(alpha));
  g.addColorStop(0.5, hex(alpha * 0.5));
  g.addColorStop(1, hex(0));
  c.fillStyle = g;
  c.fill(ell(x, y, r));
}

/** Aplica translate/rotate/scale só durante fn. */
export function at(c, x, y, fn, rot = 0, sx = 1, sy = sx) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sx, sy);
  fn();
  c.restore();
}

// ---------- Rosto ----------
/** state: open | wide | happy | closed | half */
export function eye(c, x, y, rx, ry, state = 'open', { iris = '#3a2216', look = [0.6, 0.2], lid = '#c98a5a', lash = false } = {}) {
  if (state === 'happy' || state === 'closed') {
    const up = state === 'happy' ? -1 : 1;
    stroke(c, `M${x - rx} ${y - up * ry * 0.2} Q${x} ${y + up * ry * 0.9} ${x + rx} ${y - up * ry * 0.2}`, INK, Math.max(1.4, rx * 0.5));
    return;
  }
  const wide = state === 'wide';
  const white = ell(x, y, rx * (wide ? 1.12 : 1), ry * (wide ? 1.12 : 1));
  part(c, white, '#ffffff', { line: 0.7 });
  c.save();
  c.clip(white);
  const ix = x + look[0] * rx * 0.35;
  const iy = y + look[1] * ry * 0.35;
  const k = wide ? 0.46 : 0.74;
  dot(c, ix, iy, rx * k, iris);
  dot(c, ix, iy, rx * k * 0.55, '#140a10');
  dot(c, ix - rx * k * 0.35, iy - rx * k * 0.45, rx * k * 0.34, '#ffffff');
  dot(c, ix + rx * k * 0.35, iy + rx * k * 0.4, rx * k * 0.16, '#ffffff');
  if (state === 'half') {
    c.fillStyle = lid;
    c.fillRect(x - rx - 1, y - ry - 2, rx * 2 + 2, ry * 0.95 + 2);
  }
  c.restore();
  const top = state === 'half' ? y - ry * 0.05 : null;
  if (top !== null) stroke(c, `M${x - rx} ${top} Q${x} ${top - ry * 0.25} ${x + rx} ${top}`, INK, 1.2);
  // cílio puxado para fora do rosto; no olho de longe fica só o contorno de cima
  else if (lash) stroke(c, `M${x + rx * 0.9} ${y - ry * 0.6} Q${x} ${y - ry * 1.3} ${x - rx * (lash === 'near' ? 1.3 : 0.9)} ${y - ry * 0.45}`, INK, 1.2);
}

/** kind: smile | grin | talk | o | flat | wavy | smirk */
export function mouth(c, x, y, w, kind = 'smile') {
  const h = w * 0.5;
  if (kind === 'smile') return stroke(c, `M${x - w / 2} ${y} Q${x} ${y + h} ${x + w / 2} ${y - 0.5}`, INK, 1.3);
  if (kind === 'smirk') return stroke(c, `M${x - w / 2} ${y + 1} Q${x} ${y + h * 0.8} ${x + w / 2} ${y - 1.8}`, INK, 1.4);
  if (kind === 'flat') return stroke(c, `M${x - w / 3} ${y + 1} L${x + w / 3} ${y + 0.4}`, INK, 1.3);
  if (kind === 'wavy') return stroke(c, `M${x - w / 2} ${y + 1} q${w / 4} -2.4 ${w / 2} 0 t${w / 2} 0`, INK, 1.3);
  let p;
  if (kind === 'o') p = ell(x, y + h * 0.3, w * 0.26, w * 0.32);
  else if (kind === 'talk') p = ell(x, y + h * 0.3, w * 0.34, w * 0.28);
  else p = path(`M${x - w * 0.6} ${y - 1} Q${x} ${y + 0.8} ${x + w * 0.6} ${y - 1.6} C${x + w * 0.5} ${y + h * 1.5} ${x - w * 0.45} ${y + h * 1.6} ${x - w * 0.6} ${y - 1} Z`);
  part(c, p, '#7a2340', { line: 0.9 });
  c.save();
  c.clip(p);
  dot(c, x, y + h * (kind === 'grin' ? 1.15 : 0.9), w * 0.34, '#ff7d8a');
  if (kind === 'grin') {
    c.fillStyle = '#ffffff';
    c.fillRect(x - w, y - 3, w * 2, 3.6);
  }
  c.restore();
}

export function cheek(c, x, y, r = 2.6) {
  c.fillStyle = 'rgba(255,90,100,0.38)';
  c.fill(ell(x, y, r, r * 0.65));
}

/** Língua de fogo: base centrada em (x, y), ponta deslocada por (dx, dy). */
export function flame(x, y, w, dx, dy) {
  const tx = x + dx;
  const ty = y + dy;
  return path(`M${x - w / 2} ${y} C${x - w * 0.8} ${y + dy * 0.45} ${tx - dx * 0.1 + w * 0.15} ${ty - dy * 0.35} ${tx} ${ty} C${tx + w * 0.05} ${ty - dy * 0.3} ${x + w} ${y + dy * 0.4} ${x + w / 2} ${y} C${x + w * 0.3} ${y + w * 0.4} ${x - w * 0.3} ${y + w * 0.4} ${x - w / 2} ${y} Z`);
}

function hand(c, x, y, skin, shade, r = 3.2) {
  part(c, ell(x, y, r, r * 0.95), skin, { shade, hi: 0, sx: 1.2, sy: 1.4 });
}

// ---------- Curupira ----------
const CURU = { skin: '#c4824e', shade: '#99582f' };

export function curupiraHead(c, { eyes = 'open', talk = 'smile', phase = 0 } = {}) {
  const flick = (k) => Math.sin(phase + k * 2.1) * 2.6;
  const tongues = [
    [-11, 3, 9, -9, -7], [-12, -3, 11, -9, -13], [-7, -9, 12, -7, -18], [1, -11, 13, -2, -20],
    [8, -9, 11, 4, -17], [12, -4, 8, 8, -10]
  ];
  const fire = (scale, dy) => join(
    ell(-1, -2, 16 * scale, 15 * scale),
    ...tongues.map(([x, y, w, ex, ey], k) => flame(x * scale, y * scale + dy, w * scale, ex * scale + flick(k), ey * scale - flick(k + 1) * 0.5))
  );
  part(c, fire(1, 0), '#ef4123', { shade: '#b8231f', hi: 0 });
  part(c, fire(0.78, 0), '#ff8a1f', { line: 0 });
  part(c, fire(0.52, -3), '#ffd43b', { line: 0 });
  part(c, ell(-12, 3, 3.6, 4.4), CURU.skin, { shade: CURU.shade, hi: 0 });
  part(c, blob([[-11, -5], [2, -11], [14, -5], [15, 4], [11, 11], [2, 14], [-8, 10], [-12, 2]]), CURU.skin, { shade: CURU.shade, sx: 2.6, sy: 2.6 });
  // franja de fogo
  part(c, path(`M-13 -2 C-12 -14 6 -17 14 -5 C9 -7 8 -6 7 -3 C5 -7 2 -8 1 -3 C-2 -8 -5 -6 -5 -1 C-8 -5 -11 -3 -13 -2 Z`), '#ff6a1f', { shade: '#d93a1c', hi: 0 });
  eye(c, 1.5, 1.5, 3.3, 4.1, eyes, { iris: '#1f6b3a', lid: CURU.skin });
  eye(c, 10.5, 1.2, 2.8, 3.9, eyes, { iris: '#1f6b3a', lid: CURU.skin });
  stroke(c, 'M-2 -3.6 Q1.5 -5.8 5 -4', '#8a2a14', 1.6);
  stroke(c, 'M8.5 -4.4 Q11 -5.8 13.4 -3.8', '#8a2a14', 1.6);
  stroke(c, 'M13.2 4.6 q2.4 1.6 -0.4 2.8', INK, 1);
  cheek(c, -3, 7);
  mouth(c, 6.5, 8.4, 8, talk);
}

function leafShape(x, y, len, wid, ang) {
  const cs = Math.cos(ang), sn = Math.sin(ang);
  const pt = (u, v) => `${x + u * cs - v * sn} ${y + u * sn + v * cs}`;
  return path(`M${pt(0, 0)} C${pt(len * 0.25, -wid)} ${pt(len * 0.7, -wid * 0.8)} ${pt(len, 0)} C${pt(len * 0.7, wid * 0.8)} ${pt(len * 0.25, wid)} ${pt(0, 0)} Z`);
}

function leaf(c, x, y, len, wid, ang, color = '#3fae5a', dark = '#1f7a4a') {
  part(c, leafShape(x, y, len, wid, ang), color, { shade: dark, hi: 0, line: 0.8, sx: 1, sy: 1.6 });
  stroke(c, `M${x} ${y} L${x + Math.cos(ang) * len * 0.75} ${y + Math.sin(ang) * len * 0.75}`, dark, 0.8);
}

/** Pé virado para trás: calcanhar redondo à direita, sola e três dedos grandes para a ESQUERDA. */
function backFoot(c, x, y, skin, shade) {
  part(c, blob([[2, -4.4], [4.6, -1], [3.6, 2.4], [-2, 2.8], [-7, 2.6], [-8, -0.6], [-4, -1.8], [-2, -4.4]], 0.9), skin, { shade, hi: 0, sx: 1, sy: 1.8 });
  [[-6, -1.8, 1.7], [-8, -0.4, 1.9], [-9, 1.8, 2.3]].forEach(([dx, dy, r]) => part(c, ell(dx, dy, r), skin, { line: 0.8 }));
}

function curupira(c, i) {
  const cheer = i >= 4;
  const hop = i === 5 ? -1.5 : 0;
  const breath = i === 1 || i === 3 ? 1 : 0;
  at(c, 0, hop, () => {
    // pernas longas e abertas, para os dois pés virados aparecerem inteiros
    part(c, tube([[40, 56], [47, 65], [51, 73]], [3.4, 2.7, 2.3]), CURU.shade, { hi: 0 });
    at(c, 52, 74.8, () => backFoot(c, 0, 0, CURU.shade, '#7c4324'));
    part(c, tube([[32, 56], [26, 65], [23, 73]], [3.4, 2.7, 2.3]), CURU.skin, { shade: CURU.shade, hi: 0 });
    at(c, 23.6, 74.8, () => backFoot(c, 0, 0, CURU.skin, CURU.shade));
  });
  at(c, 0, hop + breath, () => {
    const armF = cheer ? [[30, 45], [19, 41], [16, i === 4 ? 32 : 28]] : i === 3 ? [[30, 46], [22, 51], [17, 45]] : [[30, 46], [23, 51], [21, 57]];
    const armB = cheer ? [[42, 45], [53, 41], [57, i === 4 ? 30 : 34]] : i === 2 ? [[42, 46], [52, 49], [57, 42]] : [[42, 46], [49, 51], [50, 57]];
    part(c, tube(armB, [3.2, 2.6, 2.3]), CURU.shade, { hi: 0 });
    hand(c, ...armB[2], CURU.skin, CURU.shade);
    part(c, blob([[31, 43], [36, 41], [42, 44], [41, 53], [36, 55], [30, 53]]), CURU.skin, { shade: CURU.shade });
    // saiote e colete de folhas
    [[31, 52, 2.1], [34, 53, 1.8], [42, 52, 1], [39, 53, 1.34], [36.4, 53.4, 1.57]].forEach(([x, y, a]) => leaf(c, x, y, 9, 4, a));
    leaf(c, 29.6, 52.6, 14, 3, 0.02, '#9bdc5a', '#3fae5a');
    leaf(c, 31, 42.6, 10, 4, 0.75);
    leaf(c, 41.6, 42.6, 9, 4, 2.3);
    part(c, tube(armF, [3.4, 2.7, 2.4]), CURU.skin, { shade: CURU.shade, hi: 0 });
    hand(c, ...armF[2], CURU.skin, CURU.shade);
  });
  at(c, 36, 31.8 + hop + breath, () => curupiraHead(c, {
    eyes: cheer ? 'happy' : 'open',
    talk: cheer ? 'grin' : i === 2 ? 'talk' : i === 1 ? 'smirk' : 'smile',
    phase: i * 1.9
  }), i === 3 ? 0.07 : 0, 0.84);
}

// ---------- Saci ----------
const SACI = { skin: '#8a5232', shade: '#623620', red: '#e8322d', redDark: '#a81c2a' };

export function saciHead(c, { eyes = 'open', talk = 'grin', flop = 0 } = {}) {
  part(c, ell(-11.5, 3, 3.6, 4.6), SACI.skin, { shade: SACI.shade, hi: 0 });
  dot(c, -11.5, 3.4, 1.4, SACI.shade);
  part(c, blob([[-11, -6], [2, -11], [13, -6], [14.5, 4], [10, 11], [1, 13.5], [-8, 10], [-11.5, 2]]), SACI.skin, { shade: SACI.shade, sx: 2.6, sy: 2.6 });
  eye(c, 1, 0.5, 3.6, 4.4, eyes, { lid: SACI.skin });
  eye(c, 10.2, 0.2, 3, 4.2, eyes, { lid: SACI.skin });
  stroke(c, 'M-2.4 -5.6 Q1 -7.6 4.6 -5.2', '#2a120c', 1.5);
  stroke(c, 'M7.8 -5.6 Q10.6 -8.4 13.2 -6.4', '#2a120c', 1.5);
  stroke(c, 'M12.6 3.6 q2.6 1.8 -0.4 3', INK, 1);
  cheek(c, -3.4, 6.4);
  mouth(c, 5.4, 7, 10, talk);
  // gorro comprido caindo para trás
  const f = flop;
  part(c, path(`M-13 -3 C-14 -16 -2 -23 8 -18 C13 -15 15 -10 14 -6 C5 -10 -4 -9 -13 -3 Z`), SACI.red, { shade: SACI.redDark, hi: 0.4 });
  part(c, path(`M-10 -11 C-10 -22 4 -24 8 -18 C1 -18 -5 -17 -8 -12 C-12 -7 -16 ${-1 + f} -23 ${1 + f} C-21 ${-4 + f} -19 -9 -10 -11 Z`), SACI.red, { shade: SACI.redDark, hi: 0.35 });
  part(c, path('M-13.6 -3.4 C-5 -10.6 6 -11.4 14.4 -6.4 L13.6 -2.8 C5 -7.4 -4 -6.8 -12.4 0 Z'), '#c4202a', { line: 0.9 });
  part(c, ell(-22.6, 1 + f, 2.6), SACI.red, { shade: SACI.redDark, hi: 0, line: 0.9 });
}

function saci(c, i) {
  // 0-1 parado, 2 agacha, 3 no ar, 4-5 risada
  const laugh = i >= 4;
  const dy = [0, 1, 6, -7, 1, -1][i];
  const hipY = 62 + dy;
  const foot = i === 3 ? [27, 69] : [31, 75.4];
  const knee = i === 2 ? [40, 71] : i === 3 ? [37, 66] : [33, hipY + 7];
  part(c, tube([[31, hipY], knee, [foot[0], foot[1] - 2]], [4.4, 3.4, 2.9]), SACI.skin, { shade: SACI.shade, hi: 0 });
  at(c, foot[0], foot[1], () => {
    part(c, blob([[-3, -3], [2, -4], [9, -0.6], [9, 2.4], [0, 2.8], [-4, 1.4]]), SACI.skin, { shade: SACI.shade, hi: 0, sx: 1, sy: 1.6 });
    stroke(c, 'M6.6 2.4 L6.2 0.4', INK, 0.8);
  }, i === 3 ? 0.45 : 0);
  at(c, 0, dy, () => {
    const armF = [
      [[24, 52], [17, 56], [15, 63]], [[24, 52], [16, 55], [13, 61]], [[24, 53], [15, 55], [11, 51]],
      [[24, 52], [14, 46], [11, 36]], [[24, 53], [19, 61], [29, 60]], [[24, 53], [18, 60], [28, 58]]
    ][i];
    const armB = [
      [[37, 52], [45, 55], [47, 62]], [[37, 52], [46, 54], [49, 60]], [[37, 53], [46, 57], [52, 53]],
      [[37, 52], [48, 47], [52, 37]], [[37, 52], [47, 50], [52, 43]], [[37, 52], [48, 47], [50, 38]]
    ][i];
    part(c, tube(armB, [3.3, 2.6, 2.3]), SACI.shade);
    hand(c, ...armB[2], SACI.skin, SACI.shade);
    part(c, blob([[25, 49], [31, 47], [37, 49], [39, 60], [31, 63], [23, 60]]), SACI.skin, { shade: SACI.shade });
    part(c, path('M23 57 Q31 60 39 57 L41 66 Q37 70 33 67 L31 64 L28 67 Q24 69 21.6 65 Z'), SACI.red, { shade: SACI.redDark });
    stroke(c, 'M23.4 58.4 Q31 61.4 39 58.4', '#ffc933', 1.8);
    part(c, tube(armF, [3.5, 2.8, 2.4]), SACI.skin, { shade: SACI.shade, hi: 0 });
    hand(c, ...armF[2], SACI.skin, SACI.shade);
  });
  at(c, 32, 36 + dy, () => saciHead(c, {
    eyes: laugh ? 'happy' : 'open',
    talk: laugh ? 'grin' : i === 2 ? 'smirk' : i === 1 ? 'smirk' : 'grin',
    flop: [0, 1.5, -4, 8, 2, -1][i]
  }), laugh ? (i === 4 ? -0.2 : -0.1) : i === 2 ? 0.08 : 0);
}

function saciWind(c, i) {
  const y = i === 3 ? 76 : 79;
  c.globalAlpha = 0.85;
  const s = i % 2 ? 3 : 0;
  stroke(c, `M${12 + s} ${y - 3} Q${28} ${y + 4} ${50 - s} ${y - 3}`, '#9fdcef', 1.8);
  stroke(c, `M${19 - s} ${y - 8} Q${12} ${y - 6} ${9 + s} ${y - 11}`, '#9fdcef', 1.5);
  stroke(c, `M${43 + s} ${y - 9} Q${53} ${y - 7} ${55 - s} ${y - 13}`, '#9fdcef', 1.5);
}

// ---------- Iara ----------
const IARA = { skin: '#bd7a4e', shade: '#94552f', hair: '#173f45', hairHi: '#2f7a72', tail: '#2fb36a', tailDark: '#167a50' };

function lilyFlower(c, x, y, r) {
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU - 1.57;
    part(c, leafShape(x, y, r, r * 0.48, a), '#ff8fc0', { shade: '#d9498a', hi: 0, line: 0.6, sx: 0.8, sy: 1 });
  }
  dot(c, x, y, r * 0.34, '#ffc933');
}

/** Cabelo de trás (antes do corpo) e rosto (depois). */
export function iaraHairBack(c, { sway = 0, len = 40 } = {}) {
  const s = sway;
  part(c, path(`M-14 -8 C-20 6 -15 16 ${-21 + s} ${len * 0.62} C${-25 + s} ${len * 0.85} ${-22 - s} ${len} ${-27 + s} ${len + 4} C${-13} ${len + 6} ${-6 + s} ${len - 4} -6 ${len * 0.7} C-2 ${len * 0.9} ${4 - s} ${len * 0.9} ${9 - s} ${len * 0.82} C4 ${len * 0.6} 12 20 15 4 C17 -12 6 -18 -2 -17 C-8 -16 -12 -14 -14 -8 Z`), IARA.hair, { shade: '#0e2b31', hi: 0 });
  stroke(c, `M-13 6 C-12 18 ${-19 + s} 24 ${-18 + s} ${len * 0.82}`, IARA.hairHi, 1.5);
  stroke(c, `M-8 12 C-6 22 ${-13 - s} 28 ${-11} ${len * 0.66}`, IARA.hairHi, 1.2);
}

export function iaraHead(c, { eyes = 'open', talk = 'smile' } = {}) {
  part(c, blob([[-10, -6], [2, -11], [12, -5], [13, 4], [8, 11], [1, 13.5], [-7, 10], [-10.5, 2]]), IARA.skin, { shade: IARA.shade, sx: 2.2, sy: 2.4 });
  eye(c, 0.5, 0.8, 3, 3.9, eyes, { lid: IARA.skin, lash: 'near', iris: '#2b3a2a' });
  eye(c, 9, 0.6, 2.5, 3.7, eyes, { lid: IARA.skin, lash: true, iris: '#2b3a2a' });
  stroke(c, 'M-2.6 -6 Q0.6 -7.6 3.6 -6.2', '#3a1c14', 1);
  stroke(c, 'M7 -6.2 Q9.4 -7.6 11.8 -6', '#3a1c14', 1);
  stroke(c, 'M11.4 4 q1.8 1.4 -0.4 2.2', INK, 0.9);
  cheek(c, -3, 6);
  mouth(c, 5, 7.6, 6.4, talk);
  part(c, path('M-13 -2 C-15 -18 8 -22 14 -8 C15 -5 14 -2 13 0 C10 -6 6 -9 3 -10 C1 -5 -5 -2 -9 -2 C-10 3 -10 8 -12 12 C-14 8 -14 3 -13 -2 Z'), IARA.hair, { shade: '#0e2b31', hi: 0 });
  stroke(c, 'M-10 -8 C-6 -15 3 -16 8 -12', IARA.hairHi, 1.6);
  lilyFlower(c, -10, -10, 7);
}

function iara(c, i) {
  const wave = i >= 2;
  const bob = i === 1 ? 1.5 : 0;
  const sway = [0, 2, -1.5, 1.5][i];
  const flip = [0, -3, 1, -4][i];
  // cauda
  const tail = [[43, 66], [50, 76], [61, 79], [72, 74], [77, 64 + flip * 0.5], [78, 56 + flip]];
  part(c, tube(tail, [9.5, 9, 7.6, 6, 4.4, 2.8]), IARA.tail, { shade: IARA.tailDark, sx: 2, sy: 3 });
  c.save();
  c.clip(tube(tail, [9.5, 9, 7.6, 6, 4.4, 2.8]));
  for (let y = 58; y < 92; y += 5) {
    for (let x = 34 + (y % 10 ? 3 : 0); x < 86; x += 6.5) stroke(c, `M${x - 3} ${y} q3 4 6 0`, '#9bdc5a', 0.9);
  }
  c.restore();
  const fy = 56 + flip;
  part(c, path(`M76 ${fy + 2} C72 ${fy - 8} 66 ${fy - 14} 66 ${fy - 20} C73 ${fy - 18} 77 ${fy - 13} 79 ${fy - 8} C81 ${fy - 15} 85 ${fy - 19} 91 ${fy - 19} C90 ${fy - 10} 86 ${fy - 2} 80 ${fy + 2} Z`), '#5fd08a', { shade: IARA.tail, hi: 0 });
  stroke(c, `M77 ${fy - 2} L69 ${fy - 16} M79 ${fy - 2} L88 ${fy - 15}`, IARA.tailDark, 0.9);

  at(c, 42, 31 + bob, () => iaraHairBack(c, { sway, len: 40 }));
  at(c, 0, bob, () => {
    const armF = wave ? [[33, 49], [22, 47], i === 2 ? [15, 36] : [21, 33]] : [[33, 49], [28, 58], [33, 66]];
    const armB = [[50, 49], [56, 58], [53, 66 + (i === 1 ? 1 : 0)]];
    part(c, tube(armB, [3.2, 2.6, 2.3]), IARA.shade);
    hand(c, ...armB[2], IARA.skin, IARA.shade, 2.8);
    part(c, blob([[37, 43], [47, 43], [52, 50], [47, 60], [50, 68], [42, 71], [35, 68], [37, 59], [32, 50]], 0.8), IARA.skin, { shade: IARA.shade });
    // corpete de folhas
    [[33, 47, 0.55], [51, 47, 2.6], [34, 52, 0.25], [50, 52, 2.9]].forEach(([x, y, a]) => leaf(c, x, y, 12, 5.4, a, '#3fae5a', '#1f7a4a'));
    [[37, 54, 1.75], [42, 54, 1.57], [47, 54, 1.35]].forEach(([x, y, a]) => leaf(c, x, y, 12, 4.6, a, '#9bdc5a', '#3fae5a'));
    [[34, 66, 0.5], [40, 68, 0.9], [50, 66, 2.6], [45, 68, 2.2]].forEach(([x, y, a]) => leaf(c, x, y, 9, 3.6, a));
    part(c, tube(armF, [3.4, 2.8, 2.4]), IARA.skin, { shade: IARA.shade, hi: 0 });
    hand(c, ...armF[2], IARA.skin, IARA.shade, 3);
    if (wave) {
      const [hx, hy] = armF[2];
      const fingers = join(ell(hx, hy, 3.2), tube([[hx - 1.6, hy - 1], [hx - 3.4, hy - 5.4]], 1.1), tube([[hx, hy - 1], [hx - 0.4, hy - 6.6]], 1.1),
        tube([[hx + 1.4, hy - 1], [hx + 2.6, hy - 5.8]], 1.1), tube([[hx + 1, hy + 1], [hx + 5, hy - 1]], 1.2));
      part(c, fingers, IARA.skin, { line: 0.9 });
    }
    [[40, 43.6], [43, 45], [46, 43.8]].forEach(([x, y]) => dot(c, x, y, 1.3, '#f2ffff'));
  });
  at(c, 42, 31 + bob, () => iaraHead(c, {
    eyes: i === 1 ? 'closed' : i === 3 ? 'happy' : 'open',
    talk: i === 3 ? 'grin' : 'smile'
  }), wave ? -0.08 : 0);
}

function water(c, i) {
  const s = [0, 3, 1, 4][i];
  c.save();
  c.translate(47, 84);
  c.scale(1, 0.22);
  const g = c.createRadialGradient(0, 0, 4, 0, 0, 44);
  g.addColorStop(0, '#1fa3c4e0');
  g.addColorStop(0.7, '#6fd3f2c0');
  g.addColorStop(1, '#6fd3f200');
  c.fillStyle = g;
  c.fill(ell(0, 0, 44));
  c.restore();
  // anéis quebrados de ondulação
  stroke(c, `M${8 + s} 83 Q${18} 90 ${34 + s} 91 M${60 - s} 91 Q76 90 ${87 - s} 83`, '#1fa3c4', 1.6);
  stroke(c, `M${16 - s} 81 q5 -3 10 0 t10 0 M${54 - s} 85 q5 -3 10 0 t10 0`, '#f2ffff', 1.6);
  stroke(c, `M${28 + s} 87 q6 -2.4 12 0 M${66 - s} 79 q5 -2.4 10 0`, '#f2ffff', 1.3);
}

// ---------- Boto ----------
function boto(c, i) {
  const rot = [-0.36, -0.13, 0.15, 0.42][i];
  const y = [22, 22, 22, 24][i];
  const beat = [2.5, -1, -2.5, 1][i];
  at(c, 36, y, () => {
    part(c, path(`M-19 0 C-24 -2 -28 ${-10 + beat} -31 ${-9 + beat} C-29 ${-2 + beat} -29 ${1 + beat} -26 ${2 + beat} C-29 ${4 + beat} -30 ${7 + beat} -30 ${11 + beat} C-25 ${9 + beat} -22 6 -17 4 Z`), '#f06f98', { shade: '#cc4a78' });
    part(c, path('M-4 -9 C-3 -15 3 -16 6 -16 C5 -13 7 -11 10 -9 Z'), '#f06f98', { shade: '#cc4a78', hi: 0 });
    const body = path('M-22 0 C-16 -9 -4 -12 8 -10 C17 -9 20 -5 22 -1 C27 -1 31 0 32 2 C31 4 26 4 22 4 C17 10 6 11 -3 9 C-12 8 -18 5 -22 3 Z');
    part(c, body, '#ff8fb0', { shade: '#e0608c', sx: 2, sy: 3.4, hi: 0.45 });
    c.save();
    c.clip(body);
    c.fillStyle = '#ffd3df';
    c.fill(path('M-12 7 C2 3 14 1 34 3 L32 16 L-12 16 Z'));
    c.restore();
    part(c, path('M2 6 C0 12 -4 15 -9 15 C-8 10 -5 7 -3 5 Z'), '#f06f98', { shade: '#cc4a78', hi: 0 });
    eye(c, 14, -3, 2.7, 3, i === 2 ? 'happy' : 'open', { look: [0.8, 0] });
    stroke(c, 'M16 3 Q22 5 29 2.4', INK, 1.1);
    cheek(c, 11, 2, 2.8);
    stroke(c, 'M-10 -7 Q-2 -10 6 -8', 'rgba(255,255,255,.6)', 1.6);
  }, rot, 0.9);
}

function botoSplash(c, i) {
  const drops = [[[8, 40], [15, 43], [5, 34], [22, 41]], [[8, 41], [13, 37]], [[60, 40], [65, 37]], [[62, 41], [68, 36], [55, 43], [66, 43]]][i];
  drops.forEach(([x, y], k) => {
    dot(c, x, y, 2.2 - (k % 2) * 0.7, '#6fd3f2');
    dot(c, x - 0.6, y - 0.6, 0.7, '#ffffff');
  });
  if (i === 0) stroke(c, 'M3 44 Q13 39 26 44', '#f2ffff', 1.8);
  if (i === 3) stroke(c, 'M46 44 Q59 39 69 44', '#f2ffff', 1.8);
}

// ---------- Mula ----------
const MULA = { coat: '#8a5a3b', dark: '#5f3a27', light: '#c99a6e' };

function mulaLeg(c, hx, hy, t, near) {
  const fx = hx + Math.sin(t) * 9;
  const lift = Math.max(0, Math.cos(t)) * 9;
  const fy = 80.5 - lift;
  const knee = [(hx + fx) / 2 + 2 + lift * 0.45, (hy + fy) / 2 + 1];
  part(c, tube([[hx, hy], knee, [fx, fy - 2]], [5.4, 3.3, 2.6]), near ? MULA.coat : MULA.dark, near ? { shade: MULA.dark, hi: 0 } : { hi: 0 });
  part(c, path(`M${fx - 3} ${fy - 3} L${fx + 3} ${fy - 3} L${fx + 4.6} ${fy + 2} L${fx - 3.6} ${fy + 2} Z`), '#3d2a2a', { line: 0.9 });
}

function mula(c, i) {
  const t = (i / 4) * TAU;
  const bob = i % 2 ? -2 : 0;
  mulaLeg(c, 33, 56 + bob, t + Math.PI, false);
  mulaLeg(c, 62, 56 + bob, t, false);
  at(c, 0, bob, () => {
    const sw = Math.sin(t) * 3;
    part(c, tube([[24, 46], [16, 50 + sw * 0.4], [12, 58 + sw]], [3.4, 2.4, 2]), MULA.coat, { shade: MULA.dark, hi: 0 });
    part(c, join(flame(13, 59 + sw, 9, -4 - sw, 13), flame(15, 60 + sw, 7, 2, 12)), MULA.dark);
    part(c, blob([[26, 42], [38, 38], [50, 42], [62, 39], [72, 46], [70, 60], [56, 65], [40, 63], [27, 62], [21, 52]]), MULA.coat, { shade: MULA.dark, sx: 3, sy: 4 });
    c.fillStyle = MULA.light;
    c.fill(ell(47, 60, 15, 3.6));
    part(c, tube([[64, 48], [72, 38], [77, 31]], [10, 7.4, 6.2]), MULA.coat, { shade: MULA.dark, sx: 3, sy: 1, hi: 0 });
    // manta colorida
    part(c, path('M38 40 Q49 45 59 40.6 L61 54 Q50 59 37 54 Z'), '#c9306b', { shade: '#8f1f4d' });
    stroke(c, 'M38 51 Q49 56 60.6 50.6', '#ffc933', 2);
    stroke(c, 'M41 44 l4 4 4 -4 4 4 4 -4', '#fff4d6', 1.2);
    // coleira
    stroke(c, 'M70 31 Q75 39 84 36', '#6b3b24', 3.6);
    dot(c, 78, 38, 2.4, '#ffc933');
  });
  mulaLeg(c, 29, 57 + bob, t, true);
  mulaLeg(c, 58, 58 + bob, t + Math.PI, true);
  // chama alegre no lugar da cabeça
  const f = Math.sin(t) * 3;
  const g = Math.cos(t) * 2.5;
  at(c, 80, 32 + bob, () => {
    const fire = (k, dy) => join(
      ell(0, dy, 13 * k, 12 * k),
      flame(-7 * k, -4 * k + dy, 12 * k, (-13 + f) * k, (-12 - g) * k),
      flame(0, -7 * k + dy, 13 * k, (-6 - f) * k, (-18 + g) * k),
      flame(7 * k, -5 * k + dy, 10 * k, (4 + g) * k, (-13 + f) * k),
      flame(-10 * k, 3 * k + dy, 9 * k, (-12 - g) * k, (-3 + f) * k)
    );
    part(c, fire(1, 0), '#ff6a1f', { shade: '#e0371f', hi: 0 });
    part(c, fire(0.77, 2), '#ffac1c', { line: 0 });
    part(c, fire(0.55, 3.4), '#ffe566', { line: 0 });
    eye(c, -1.5, 0, 3, 3.9, i === 3 ? 'happy' : 'open', { iris: '#7a2a10' });
    eye(c, 7, 0, 2.6, 3.7, i === 3 ? 'happy' : 'open', { iris: '#7a2a10' });
    cheek(c, -5, 5);
    cheek(c, 10, 5, 2);
    mouth(c, 3, 5.6, 7.6, i % 2 ? 'grin' : 'smile');
  }, 0, 0.93);
}

// ---------- Boitatá ----------
const BOI = { red: '#e8432a', dark: '#a82329', orange: '#ff8a1f', yellow: '#ffd43b', pale: '#fff0b0' };

export function boitataHead(c, { eyes = 'half', talk = false, phase = 0 } = {}) {
  const f = (k) => Math.sin(phase + k * 1.7) * 3;
  // crista
  const crest = (k) => join(
    flame(-18, -10, 16 * k, (-20 + f(1)) * k, (-10 + f(2) * 0.6) * k),
    flame(-9, -19, 17 * k, (-14 - f(2)) * k, (-19 + f(0) * 0.6) * k),
    flame(5, -22, 14 * k, (-7 + f(0)) * k, -18 * k),
    flame(-21, 4, 13 * k, (-18 - f(0)) * k, (-1 + f(1)) * k)
  );
  part(c, crest(1), BOI.orange, { shade: BOI.red, hi: 0 });
  part(c, crest(0.6), BOI.yellow, { line: 0 });
  const skull = blob([[-22, -8], [-8, -23], [10, -22], [20, -11], [34, -5], [38, 6], [32, 15], [14, 18], [-4, 23], [-19, 15], [-25, 3]]);
  part(c, skull, BOI.red, { shade: BOI.dark, sx: 3.4, sy: 4.4, hi: 0.4 });
  c.save();
  c.clip(skull);
  c.fillStyle = BOI.orange;
  c.fill(ell(28, 10, 17, 10, -0.1));
  c.fillStyle = BOI.pale;
  c.fill(ell(16, 22, 25, 8, -0.1));
  c.restore();
  // focinho e sorriso sereno
  dot(c, 31, -0.5, 1.6, INK);
  dot(c, 36, 1.5, 1.3, INK);
  if (talk) {
    part(c, path('M6 9 Q20 13 34 8 Q28 22 16 21 Q9 18 6 9 Z'), '#7a2340', { line: 1 });
    c.fillStyle = '#ff7d8a';
    c.fill(ell(20, 18, 8, 2.6));
  } else {
    stroke(c, 'M5 9 Q19 16.5 33 8.4', INK, 1.8);
    stroke(c, 'M3.4 7.4 q0.6 3 3.6 3.2', INK, 1.3);
  }
  // olhos de farol
  [[-4, -5, 9.4, 10], [15, -6, 7.6, 8.8]].forEach(([x, y, rx, ry]) => {
    part(c, ell(x, y, rx + 1.8, ry + 1.8), BOI.dark, { line: 0.9 });
    const eyeShape = ell(x, y, rx, ry);
    if (eyes === 'closed') {
      part(c, eyeShape, BOI.orange, { shade: BOI.red, hi: 0 });
      stroke(c, `M${x - rx * 0.8} ${y} Q${x} ${y + ry * 0.6} ${x + rx * 0.8} ${y}`, INK, 2);
      return;
    }
    const g = c.createRadialGradient(x + 1, y + 1, 1, x, y, rx + 1);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#fff27a');
    g.addColorStop(1, '#ffc21a');
    part(c, eyeShape, g, { line: 0.9 });
    dot(c, x + rx * 0.22, y + ry * 0.24, rx * 0.44, '#7a3b0c');
    dot(c, x + rx * 0.22, y + ry * 0.24, rx * 0.24, '#1c0c08');
    dot(c, x, y + ry * 0.02, rx * 0.18, '#ffffff');
    c.save();
    c.clip(eyeShape);
    c.fillStyle = BOI.orange;
    c.fillRect(x - rx - 1, y - ry - 1, rx * 2 + 2, ry * 0.68);
    c.restore();
    stroke(c, `M${x - rx} ${y - ry * 0.34} Q${x} ${y - ry * 0.52} ${x + rx} ${y - ry * 0.3}`, INK, 1.5);
  });
  // sobrancelhas longas de ancião
  const brow = (d) => part(c, path(d), '#fff7dc', { shade: '#f2c96a', hi: 0, line: 0.9, sx: 1, sy: 1.6 });
  brow(`M6 -16 C0 -22 -9 -22 -15 -18 C-21 -14 -28 -13 ${-33 + f(1) * 0.5} ${-18 + f(2) * 0.6} C-31 -10 -24 -6 -17 -9 C-10 -15 -1 -15 6 -12 Z`);
  brow(`M10 -16 C13 -21 20 -21 25 -15 C27 -12 30 -11 ${34 + f(0) * 0.4} -14 C33 -7 27 -6 23 -9 C19 -13 14 -13 10 -12 Z`);
  // bigodes longos e ondulados, afinando na ponta
  const whisker = (d) => part(c, path(d), BOI.pale, { shade: '#f2c96a', hi: 0, line: 0.9, sx: 1, sy: 1 });
  const a = f(1) * 0.6;
  const b = f(2) * 0.6;
  whisker(`M29 6 C40 6 45 14 ${40 + a} 21 C37 26 ${39 + a} 29 ${43 + a} 29 C36 33 31 27 ${35 + a} 20 C38 14 35 11 28 10 Z`);
  whisker(`M12 12 C6 17 4 23 ${8 - b} 28 C11 32 ${9 - b} 35 ${4 - b} 34 C10 40 18 35 ${14 - b} 27 C11 22 13 18 17 15 Z`);
}

function boitataBody(c, i) {
  const phase = (i / 4) * TAU;
  const N = 36;
  const pts = [];
  const radii = [];
  for (let k = 0; k <= N; k++) {
    const u = k / N;
    const x = 26 + u * 170;
    const wave = Math.sin(u * 10.5 - phase) * (16 * (1 - u * u * 0.7));
    const rise = u > 0.72 ? ((u - 0.72) / 0.28) ** 2 * 24 : 0;
    pts.push([x, 84 + wave - rise]);
    radii.push(3 + 15 * Math.min(1, u * 1.35));
  }
  // chamas no dorso e na ponta da cauda
  const fire = (s) => join(
    ...pts.map(([x, y], k) => {
      if (k % 4 !== 2 || k > N - 2) return new Path2D();
      const r = radii[k];
      const f = Math.sin(phase * 1 + k * 1.3) * 3;
      return flame(x, y - r * 0.6, (8 + r * 0.6) * s, (-9 + f) * s, (-(r * 0.7 + 9) + f * 0.6) * s);
    }),
    flame(pts[0][0] + 2, pts[0][1], 9 * s, (-19 - Math.sin(phase) * 2) * s, (-8 + Math.cos(phase) * 7) * s),
    flame(pts[0][0] + 2, pts[0][1] + 1, 8 * s, -16 * s, (7 + Math.sin(phase) * 3) * s)
  );
  part(c, fire(1), BOI.orange, { shade: BOI.red, hi: 0 });
  part(c, fire(0.62), BOI.yellow, { line: 0 });
  const body = tube(pts, radii);
  part(c, body, BOI.red, { shade: BOI.dark, sx: 1, sy: 6, hi: 0 });
  c.save();
  c.clip(body);
  // barriga clara com gomos
  const belly = pts.map(([x, y], k) => [x, y + radii[k] * 0.72]);
  c.beginPath();
  belly.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = BOI.yellow;
  c.lineWidth = 10;
  c.stroke();
  for (let k = 3; k < N; k += 2) {
    const [x, y] = pts[k];
    const r = radii[k];
    stroke(c, `M${x + 1} ${y + r * 0.42} L${x - 1} ${y + r + 1}`, BOI.orange, 1.6);
    stroke(c, `M${x - 3} ${y - r * 0.55} Q${x + 5} ${y - r * 0.15} ${x - 3} ${y + r * 0.22}`, BOI.orange, 2.2);
  }
  c.restore();
}

function boitata(c, i) {
  const phase = (i / 4) * TAU;
  boitataBody(c, i);
  at(c, 201, 53 + Math.sin(phase) * 2.4, () => boitataHead(c, {
    phase,
    eyes: 'half'
  }), Math.sin(phase + 1) * 0.03, 1.12);
}

function boitataLight(c, i) {
  const y = 53 + Math.sin((i / 4) * TAU) * 2.4;
  const k = i % 2 ? 1 : 0.85;
  glow(c, 196.5, y - 5.6, 24, '#fff27a', 0.5 * k);
  glow(c, 218, y - 6.7, 19, '#fff27a', 0.45 * k);
}

function boitataAura(c, i) {
  const t = (i / 4) * TAU;
  for (let k = 0; k < 7; k++) {
    const x = 30 + k * 28;
    glow(c, x, 82 + Math.sin(x * 0.06 - t) * 14, 24, '#ff9e3d', 0.35);
  }
  // fagulhas
  for (let k = 0; k < 9; k++) {
    const x = 20 + ((k * 47) % 150);
    const y = 34 + ((k * 23 + i * 9) % 36);
    dot(c, x, y, k % 3 ? 1.1 : 1.7, '#ffc933');
  }
}

// ---------- Bichos pequenos ----------
function claw(c, x, y, ang, open) {
  at(c, x, y, () => {
    const p = path(`M-3.4 2 C-6 -1 -4 -6 1 -6.4 C3.4 -6.4 5 -5 5.4 -3.4 L1 -2 L${5.6 - open * 0.3} ${-0.6 + open} C5 ${3 + open * 0.5} 0 5 -3.4 2 Z`);
    part(c, p, '#ff6b5e', { shade: '#d23c3c', hi: 0.4, sx: 1, sy: 1.6 });
  }, ang);
}

function crab(c, i) {
  const waving = i >= 2;
  const bob = i === 1 ? -1 : 0;
  const step = i === 1 ? 1.8 : -1.2;
  c.translate(2.8, 3.6);
  c.scale(0.84, 0.84);
  [-1, 1].forEach((s) => {
    for (let k = 0; k < 3; k++) {
      const x = 20 + s * (8 + k * 1.6);
      const d = (k % 2 ? step : -step) * (waving ? 0.3 : 1);
      const foot = [20 + s * (12.5 + k * 1.8) + d, 23.4 - (k === 2 ? 2.4 : k === 1 ? 0.6 : 0)];
      part(c, tube([[x, 18 + bob], [foot[0] - s * 1, foot[1] - 4], foot], [1.5, 1.2, 0.8]), '#e0503f', { line: 0.8 });
    }
  });
  const lift = i === 2 ? 0 : -3;
  const left = waving ? [8, 16] : [7.5, 15 + bob + (i === 1 ? -1.5 : 0)];
  const right = waving ? [32 + (i === 3 ? 0.4 : -1), 8 + lift * 0.6] : [32.5, 15 + bob + (i === 1 ? 0 : -1.5)];
  part(c, tube([[13, 18 + bob], left], [2, 1.7]), '#e0503f', { line: 0.8 });
  part(c, tube([[27, 18 + bob], right], [2, 1.7]), '#e0503f', { line: 0.8 });
  claw(c, ...left, -1.15, waving ? 1 : i * 2);
  claw(c, ...right, waving ? (i === 2 ? -0.3 : 0.45) : -0.25, waving ? (i === 2 ? 3 : 0.5) : 2 - i * 2);
  part(c, tube([[17, 14 + bob], [16, 8 + bob]], 1.3), '#e0503f', { line: 0.8 });
  part(c, tube([[23, 14 + bob], [24.4, 8 + bob]], 1.3), '#e0503f', { line: 0.8 });
  part(c, path(`M9.5 ${18 + bob} C9.5 ${11 + bob} 15 ${11.5 + bob} 20 ${11.5 + bob} C26 ${11.5 + bob} 30.5 ${12 + bob} 30.5 ${18 + bob} C29 ${24 + bob} 11 ${24 + bob} 9.5 ${18 + bob} Z`), '#ff6b5e', { shade: '#d23c3c', hi: 0.45, sx: 1.6, sy: 2.4 });
  eye(c, 15.8, 7.4 + bob, 3, 3.3, 'open', { look: [0.6, 0] });
  eye(c, 24.6, 7.4 + bob, 3, 3.3, 'open', { look: [i === 3 ? -0.6 : 0.6, 0] });
  mouth(c, 20.4, 18 + bob, 5.6, waving ? 'grin' : 'smile');
}

function bird(c, i) {
  const wing = [-1, -0.1, 0.85, -0.1][i];
  const bob = [1.5, 0, -1.5, 0][i];
  at(c, 0.7, bob + 0.8, () => {
    // asa de trás
    at(c, 17, 14, () => part(c, path(`M-3 0 C-4 ${wing * 6} -2 ${wing * 10} 2 ${wing * 11} C5 ${wing * 7} 6 ${wing * 3} 5 0 Z`), '#1d5fa8', { line: 0.9 }), -0.3);
    part(c, path('M11 16 L4 12.4 L6.4 16.4 L4 19 L5 21 L12 20 Z'), '#1fa3c4', { shade: '#0f6f94', hi: 0 });
    const body = blob([[9, 16], [15, 11], [21, 6.6], [28, 9], [28, 15], [24, 21], [15, 22]]);
    part(c, body, '#2f8fe0', { shade: '#1d5fa8', hi: 0.45, sx: 1.6, sy: 2.4 });
    c.save();
    c.clip(body);
    c.fillStyle = '#ffd43b';
    c.fill(ell(23, 20, 9, 6, -0.3));
    c.restore();
    part(c, path('M27 10 C31 9.4 33.4 11 33.4 13.4 C33.4 15 32.4 15.8 31.6 16 C31.6 14.6 30 13.8 27.4 14 Z'), '#ffac1c', { shade: '#d9770a', hi: 0, line: 0.9 });
    eye(c, 24.2, 11, 2.7, 3, 'open', { look: [0.7, 0] });
    cheek(c, 23, 15.4, 2);
    at(c, 16.5, 15, () => part(c, path(`M-5 -1.6 C-6 ${wing * 5} -8 ${wing * 9} -6 ${wing * 11} C0 ${wing * 10} 5 ${wing * 5} 5.4 -0.4 C2 1.6 -2 2.4 -5 -1.6 Z`), '#46b6f0', { shade: '#1fa3c4', hi: 0.4, line: 1, sx: 1, sy: 1.6 }));
  }, 0, 0.94);
}

function windBands(c, i) {
  const t = (i / 4) * TAU;
  for (let k = 0; k < 9; k++) {
    const u = k / 8; // 0 = base, 1 = topo
    const y = 89 - u * 74;
    const rx = 7 + u * 23 + Math.sin(t + k * 2) * 1.6;
    const x = 37.2 + Math.sin(t + k * 0.8) * (1.6 + u * 2);
    const ry = 3.4 + u * 4.4;
    c.fillStyle = k % 2 ? 'rgba(217,246,255,0.82)' : 'rgba(160,220,240,0.78)';
    c.fill(ell(x, y, rx, ry));
    c.strokeStyle = 'rgba(15,111,148,0.85)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, t + k, t + k + 3.9);
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.6;
    c.beginPath();
    c.ellipse(x, y - 1, rx * 0.66, ry * 0.5, 0, t * 1 + k * 2, t + k * 2 + 1.8);
    c.stroke();
  }
}

function windLeaves(c, i) {
  const t = (i / 4) * TAU;
  [[0.1, 0], [0.32, 2.4], [0.5, 4.4], [0.68, 1.2], [0.86, 3.4], [0.98, 5.4]].forEach(([u, a], k) => {
    const ang = t + a;
    const x = 36 + Math.cos(ang) * (8 + u * 17);
    const y = 86 - u * 66 + Math.sin(ang) * 5;
    const color = ['#3fae5a', '#9bdc5a', '#e0b060'][k % 3];
    leaf(c, x, y, 9, 3.6, ang + 1.8, color, k % 3 === 2 ? '#a8761f' : '#1f7a4a');
  });
}

export function bakeCreatures(scene) {
  sheet(scene, 'curupira', 72, 84, 6, { draw: curupira });
  sheet(scene, 'saci', 64, 84, 6, { draw: saci, under: saciWind });
  sheet(scene, 'iara', 96, 96, 4, { draw: iara, over: water });
  sheet(scene, 'boto', 72, 48, 4, { draw: boto, over: botoSplash });
  sheet(scene, 'mula', 104, 88, 4, { draw: mula, under: (c, i) => glow(c, 79, 27 - (i % 2) * 2, 25, '#ffb02e', 0.55) });
  sheet(scene, 'boitata', 256, 120, 4, { draw: boitata, under: boitataAura, over: boitataLight, line: 3 });
  sheet(scene, 'crab', 40, 28, 4, { draw: crab, line: 1.8 });
  sheet(scene, 'bird', 36, 28, 4, { draw: bird, line: 1.8 });
  sheet(scene, 'whirlwind', 72, 96, 4, { draw: (c, i) => { windBands(c, i); windLeaves(c, i); }, line: 0 });
}
