// Objetos do jogo (design.md §7): contorno ink de 3 px, luz do alto à esquerda.
// crate, log, island e option têm o topo sólido em y=0 da textura.
import { C } from '../constants.js';
import { createRng } from '../logic/rng.js';
import { bake, blob, dark, ellipse, fill, inked, leaf, light, lin, mix, poly, rad, rect, rgb, stroke, TAU } from './scenery.js';

const box = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};
const sideLight = (ctx, x0, x1, c) => lin(ctx, x0, 0, x1, 0, [[0, light(c, 0.22)], [0.45, c], [1, dark(c, 0.35)]]);
const star = (ctx, x, y, R, r, n = 5, turn = -Math.PI / 2) => poly(ctx, Array.from({ length: n * 2 }, (_, i) => {
  const a = (i * Math.PI) / n + turn;
  const k = i % 2 ? r : R;
  return [x + Math.cos(a) * k, y + Math.sin(a) * k];
}));
const line = (ctx, pts, style, width) => {
  poly(ctx, pts, false);
  stroke(ctx, style, width);
};

function ship(ctx) {
  // Mastros.
  for (const [x, top] of [[92, 10], [172, 34]]) {
    box(ctx, x - 4, top, 8, 160 - top, 3);
    inked(ctx, sideLight(ctx, x - 4, x + 4, C.wood), 2);
  }
  line(ctx, [[92, 14], [18, 146]], C.woodDark, 2);
  line(ctx, [[92, 14], [172, 40]], C.woodDark, 2);
  line(ctx, [[172, 38], [252, 140]], C.woodDark, 2);
  const sail = (x, y, w, h, emblem) => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.quadraticCurveTo(x + w / 2 + 16, y + h * 0.6, x + w / 2 - 2, y + h);
    ctx.quadraticCurveTo(x + 4, y + h - 13, x - w / 2 + 3, y + h);
    ctx.quadraticCurveTo(x - w / 2 + 14, y + h * 0.5, x - w / 2, y);
    ctx.closePath();
    inked(ctx, lin(ctx, x - w / 2, y, x + w / 2, y + h, [[0, 0xffffff], [0.5, C.paper], [1, 0xdcc08e]]), 2.5);
    for (const k of [-0.22, 0.2]) {
      ctx.beginPath();
      ctx.moveTo(x + k * w, y + 2);
      ctx.quadraticCurveTo(x + k * w + 11, y + h * 0.5, x + k * w + 2, y + h - 8);
      stroke(ctx, rgb(0xb58f5c, 0.45), 1.5);
    }
    if (emblem) {
      const cx = x + 5;
      const cy = y + h * 0.46;
      star(ctx, cx, cy, 23, 14, 9);
      fill(ctx, C.goldDark);
      ellipse(ctx, cx, cy, 12);
      fill(ctx, C.gold);
    }
    box(ctx, x - w / 2 - 6, y - 4, w + 12, 7, 3);
    inked(ctx, C.wood, 1.5);
  };
  sail(92, 30, 88, 86, true);
  sail(172, 58, 66, 62, false);
  poly(ctx, [[93, 4], [132, 10], [93, 18]]);
  inked(ctx, C.coral, 2);
  poly(ctx, [[173, 28], [198, 33], [173, 39]]);
  inked(ctx, C.gold, 2);
  // Gurupés.
  line(ctx, [[222, 158], [254, 136]], C.ink, 9);
  line(ctx, [[222, 158], [254, 136]], C.wood, 4);
  // Casco.
  const hull = () => {
    ctx.beginPath();
    ctx.moveTo(14, 126);
    ctx.lineTo(70, 130);
    ctx.lineTo(72, 156);
    ctx.quadraticCurveTo(140, 168, 200, 154);
    ctx.lineTo(244, 142);
    ctx.quadraticCurveTo(232, 196, 192, 217);
    ctx.lineTo(60, 217);
    ctx.quadraticCurveTo(24, 200, 14, 126);
    ctx.closePath();
  };
  hull();
  inked(ctx, lin(ctx, 0, 126, 0, 217, [[0, 0xc47e46], [0.4, C.wood], [1, 0x4e2b1c]]), 3);
  ctx.save();
  ctx.clip();
  for (const y of [172, 186, 200]) {
    ctx.beginPath();
    ctx.moveTo(10, y - 8);
    ctx.quadraticCurveTo(130, y + 8, 250, y - 14);
    stroke(ctx, rgb(C.ink, 0.35), 1.8);
  }
  ctx.beginPath();
  ctx.moveTo(10, 156);
  ctx.quadraticCurveTo(140, 176, 250, 148);
  stroke(ctx, C.gold, 6);
  ctx.restore();
  for (const x of [62, 100, 138, 176]) {
    ellipse(ctx, x, 184, 7);
    inked(ctx, C.goldDark, 1.5);
    ellipse(ctx, x, 184, 3.8);
    fill(ctx, 0x2c5a78);
  }
  box(ctx, 10, 118, 64, 12, 3);
  inked(ctx, C.woodDark, 2);
  for (const x of [20, 34, 48, 62]) {
    box(ctx, x - 3, 106, 6, 13, 2);
    inked(ctx, C.wood, 1.5);
  }
  box(ctx, 10, 102, 62, 7, 3);
  inked(ctx, 0xc47e46, 1.5);
  box(ctx, 34, 136, 14, 14, 3);
  inked(ctx, 0xffe58a, 1.5);
}

function blade(ctx, x, y, angle, len, droop, color) {
  const ex = x + Math.cos(angle) * len;
  const ey = y + Math.sin(angle) * len + droop;
  const mx = x + Math.cos(angle) * len * 0.55;
  const my = y + Math.sin(angle) * len * 0.55 - droop * 0.45;
  const side = (dir) => Array.from({ length: 23 }, (_, k) => {
    const t = (k + 1) / 24;
    const u = 1 - t;
    const px = u * u * x + 2 * u * t * mx + t * t * ex;
    const py = u * u * y + 2 * u * t * my + t * t * ey;
    const a = Math.atan2(2 * u * (my - y) + 2 * t * (ey - my), 2 * u * (mx - x) + 2 * t * (ex - mx));
    const w = Math.sin(Math.PI * Math.min(0.92, t * 0.85 + 0.08)) * len * 0.19 * (k % 2 ? 0.66 : 1);
    return [px - Math.sin(a) * w * dir - Math.cos(a) * (k % 2 ? 0 : len * 0.035), py + Math.cos(a) * w * dir - Math.sin(a) * (k % 2 ? 0 : len * 0.035)];
  });
  poly(ctx, [[x, y], ...side(1), [ex, ey], ...side(-1).reverse()]);
  inked(ctx, color, 2);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx, my, x + (ex - x) * 0.88, y + (ey - y) * 0.88);
  stroke(ctx, light(color, 0.45), 1.8);
}

function palmTree(ctx) {
  const trunk = () => {
    ctx.beginPath();
    ctx.moveTo(44, 190);
    ctx.quadraticCurveTo(48, 118, 68, 56);
    ctx.lineTo(80, 60);
    ctx.quadraticCurveTo(66, 124, 68, 190);
    ctx.closePath();
  };
  trunk();
  inked(ctx, sideLight(ctx, 46, 76, 0xb0743c), 3);
  ctx.save();
  trunk();
  ctx.clip();
  for (let y = 70; y < 190; y += 12) {
    ctx.beginPath();
    ctx.moveTo(34, y - 3);
    ctx.quadraticCurveTo(58, y + 6, 90, y - 4);
    stroke(ctx, rgb(C.woodDark, 0.8), 2.5);
  }
  ctx.restore();
  const tips = [[-1.75, 46, 2, C.leafDark], [-2.45, 62, 14, C.leaf], [-1.0, 54, 6, C.leaf], [-2.98, 62, 34, 0x2e9452], [-0.3, 54, 26, 0x2e9452], [2.7, 48, 30, C.leafDark], [0.4, 44, 30, C.leafDark]];
  for (const [a, l, d, c] of tips) blade(ctx, 72, 58, a, l, d, c);
  for (const [x, y] of [[64, 66], [80, 68], [72, 75]]) {
    ellipse(ctx, x, y, 8.5);
    inked(ctx, rad(ctx, x - 3, y - 3, 1, 10, [[0, 0xc98a4a], [1, C.woodDark]]), 2);
  }
}

function bush(ctx) {
  const shape = [[5, 50], [3, 34], [13, 23], [22, 26], [27, 10], [43, 4], [56, 12], [62, 20], [76, 16], [86, 30], [85, 50]];
  blob(ctx, shape);
  inked(ctx, lin(ctx, 0, 4, 0, 50, [[0, 0x56c064], [1, C.leafDark]]), 2.5);
  ctx.save();
  ctx.clip();
  for (const [x, y, a] of [[14, 33, -2.2], [31, 18, -1.9], [40, 14, -1.2], [54, 24, -0.8], [71, 27, -1.8], [23, 40, -1.4], [47, 36, -2], [66, 40, -1], [79, 38, -0.6]]) leaf(ctx, x, y + 6, 14, a, 6, C.leafLight);
  ctx.restore();
  for (const [x, y] of [[22, 35], [60, 29], [44, 25]]) {
    for (let k = 0; k < 5; k++) leaf(ctx, x, y, 7, (k * TAU) / 5, 3.2, C.coral);
    ellipse(ctx, x, y, 2.2);
    fill(ctx, C.gold);
  }
}

function crate(ctx) {
  rect(ctx, 0, 0, 48, 48, C.ink);
  rect(ctx, 3, 3, 42, 42, sideLight(ctx, 3, 45, 0xc48046));
  for (const x of [14, 24, 34]) rect(ctx, x, 9, 1.5, 30, rgb(C.woodDark, 0.6));
  line(ctx, [[10, 38], [38, 10]], C.ink, 10);
  line(ctx, [[10, 38], [38, 10]], 0xd9985a, 6);
  for (const [x, y, w, h] of [[3, 3, 42, 7], [3, 38, 42, 7], [3, 3, 7, 42], [38, 3, 7, 42]]) {
    rect(ctx, x, y, w, h, 0xa9693a);
    rect(ctx, x, y, w, 2, 0xe3a86a);
  }
  ctx.strokeStyle = rgb(C.ink, 0.8);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 10, 28, 28);
  for (const [x, y] of [[6.5, 6.5], [41.5, 6.5], [6.5, 41.5], [41.5, 41.5]]) {
    ellipse(ctx, x, y, 1.8);
    fill(ctx, C.ink);
  }
}

function log(ctx) {
  box(ctx, 0, 0, 110, 26, [6, 6, 12, 12]);
  fill(ctx, C.ink);
  box(ctx, 3, 3, 104, 20, [3, 3, 9, 9]);
  fill(ctx, lin(ctx, 0, 3, 0, 23, [[0, 0xc58650], [0.35, C.wood], [1, 0x4e2b1c]]));
  for (const [x, y, w] of [[24, 10, 20], [52, 16, 26], [68, 8, 14], [30, 19, 12]]) line(ctx, [[x, y], [x + w, y]], rgb(C.ink, 0.4), 1.5);
  for (const x of [12, 98]) {
    ellipse(ctx, x, 13, 9, 10);
    inked(ctx, 0xe8b878, 1);
    for (const r of [6, 3]) {
      ellipse(ctx, x, 13, r * 0.9, r);
      stroke(ctx, rgb(C.woodDark, 0.8), 1.2);
    }
  }
  box(ctx, 34, 2, 30, 6, 3);
  fill(ctx, C.leaf);
  for (const [x, r] of [[38, 4], [47, 5], [57, 3.5]]) {
    ellipse(ctx, x, 6, r, r * 0.7);
    fill(ctx, C.leaf);
  }
  rect(ctx, 36, 2.5, 22, 1.8, C.leafLight);
}

function sign(ctx) {
  box(ctx, 27, 30, 10, 36, 2);
  inked(ctx, sideLight(ctx, 27, 37, C.wood), 2.5);
  poly(ctx, [[5, 7], [44, 7], [59, 23], [44, 39], [5, 39]]);
  inked(ctx, lin(ctx, 0, 7, 0, 39, [[0, 0xeab676], [1, 0xb9763f]]), 3);
  line(ctx, [[10, 15], [40, 15]], rgb(C.woodDark, 0.35), 1.5);
  line(ctx, [[10, 31], [38, 31]], rgb(C.woodDark, 0.35), 1.5);
  poly(ctx, [[14, 19], [31, 19], [31, 13], [46, 23], [31, 33], [31, 27], [14, 27]]);
  inked(ctx, C.paper, 1.5);
  for (const x of [23, 41]) leaf(ctx, x, 64, 11, x < 32 ? -2.3 : -0.8, 4, C.leaf);
}

function basket(ctx) {
  ctx.beginPath();
  ctx.ellipse(28, 20, 20, 15, 0, Math.PI, TAU);
  stroke(ctx, C.ink, 8);
  stroke(ctx, 0xc99550, 3.5);
  const body = () => poly(ctx, [[5, 20], [51, 20], [43, 46], [13, 46]]);
  body();
  inked(ctx, sideLight(ctx, 5, 51, 0xd9a55c), 2.5);
  ctx.save();
  body();
  ctx.clip();
  for (let y = 24; y < 46; y += 7) {
    for (let x = 4 + ((y / 7) % 2) * 4; x < 52; x += 9) {
      box(ctx, x, y, 6, 4.5, 2);
      fill(ctx, rgb(C.woodDark, 0.45));
      rect(ctx, x, y - 2, 6, 1.5, rgb(0xffe2a0, 0.7));
    }
  }
  ctx.restore();
  box(ctx, 3, 16, 50, 9, 4);
  inked(ctx, 0xb9813f, 2.5);
  for (let x = 8; x < 50; x += 8) line(ctx, [[x, 23], [x + 5, 18]], rgb(0xffe2a0, 0.8), 1.8);
}

function splat(ctx) {
  blob(ctx, [[3, 8], [8, 5], [8, 2], [12, 5], [17, 2], [19, 6], [24, 8], [21, 11], [22, 16], [18, 13], [13, 15], [10, 12], [6, 14], [6, 10]]);
  inked(ctx, 0xfbfdf2, 1.4);
  ellipse(ctx, 14, 8.5, 4, 3);
  fill(ctx, 0x8fa86a);
}

function drop(ctx) {
  ctx.beginPath();
  ctx.moveTo(4, 1.6);
  ctx.quadraticCurveTo(7.2, 6, 6.6, 8);
  ctx.arc(4, 8, 2.6, 0, Math.PI);
  ctx.quadraticCurveTo(0.8, 6, 4, 1.6);
  ctx.closePath();
  inked(ctx, 0xfbfdf2, 0.8);
}

function island(ctx) {
  const rock = () => poly(ctx, [[3, 6], [157, 6], [154, 34], [142, 40], [138, 62], [118, 70], [112, 90], [94, 96], [84, 117], [72, 108], [66, 90], [44, 82], [40, 62], [18, 56], [14, 36], [6, 30]]);
  // Raízes e cipós atrás da pedra.
  for (const [x, y, l, s] of [[26, 48, 36, 1], [128, 58, 42, -1], [56, 78, 30, 1], [146, 30, 34, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 8 * s, y + l * 0.5, x - 2 * s, y + l);
    stroke(ctx, C.ink, 4.5);
    stroke(ctx, 0x4e8a4a, 2);
    leaf(ctx, x - 2 * s, y + l, 10, 1.2, 4, C.leaf);
  }
  rock();
  inked(ctx, lin(ctx, 0, 12, 0, 118, [[0, 0xa89fb8], [0.45, C.stone], [1, 0x453d60]]), 3);
  ctx.save();
  rock();
  ctx.clip();
  for (const pts of [[[8, 30], [38, 26], [44, 56], [20, 54]], [[60, 40], [92, 36], [98, 62], [70, 70]], [[108, 30], [136, 34], [130, 58], [112, 60]], [[72, 76], [96, 74], [88, 100]]]) {
    poly(ctx, pts);
    fill(ctx, rgb(0xc4bcd6, 0.35));
    line(ctx, [pts[pts.length - 1], pts[0], pts[1]], rgb(0xe6e0f4, 0.5), 2);
    line(ctx, [pts[1], pts[2]], rgb(C.ink, 0.45), 2);
  }
  poly(ctx, [[120, 0], [160, 0], [160, 90], [96, 120], [104, 70]]);
  fill(ctx, rgb(0x2c2466, 0.22));
  ctx.restore();
  // Terra e grama: topo reto em y=0.
  const turf = () => {
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.quadraticCurveTo(0, 0, 3, 0);
    ctx.lineTo(157, 0);
    ctx.quadraticCurveTo(160, 0, 160, 3);
    ctx.lineTo(160, 14);
    for (let x = 160; x > 0; x -= 16) ctx.quadraticCurveTo(x - 8, x % 32 ? 30 : 23, x - 16, 14);
    ctx.closePath();
  };
  turf();
  fill(ctx, lin(ctx, 0, 0, 0, 26, [[0, C.leafLight], [0.3, C.leaf], [1, C.leafDark]]));
  stroke(ctx, C.ink, 2.5);
  rect(ctx, 2, 0, 156, 3.5, 0xc4f07a);
  for (let x = 10; x < 152; x += 13) line(ctx, [[x, 9], [x + 2, 5], [x + 4, 9]], rgb(0xd8ff96, 0.8), 1.4);
  for (const x of [22, 118]) {
    ellipse(ctx, x, 12, 2.6);
    fill(ctx, C.paper);
  }
}

function option(ctx) {
  box(ctx, 0, 0, 70, 34, [4, 4, 11, 11]);
  fill(ctx, C.ink);
  box(ctx, 2.5, 2.5, 65, 29, [2, 2, 9, 9]);
  fill(ctx, lin(ctx, 0, 0, 0, 34, [[0, 0xbdb4cc], [0.5, C.stone], [1, C.stoneDark]]));
  rect(ctx, 3, 0, 64, 2.5, 0xd9d2ea);
  box(ctx, 9, 4.5, 52, 25, 6);
  fill(ctx, C.paper);
  stroke(ctx, C.ink, 1.8);
  rect(ctx, 12, 26, 46, 2, rgb(C.sandDark, 0.6));
  for (const x of [5.5, 64.5]) {
    ellipse(ctx, x, 17, 1.8);
    fill(ctx, 0x453d60);
  }
}

function sapling(ctx) {
  ctx.beginPath();
  ctx.ellipse(18, 38, 14, 8, 0, Math.PI, TAU);
  ctx.closePath();
  inked(ctx, lin(ctx, 0, 30, 0, 38, [[0, C.wood], [1, C.woodDark]]), 2);
  line(ctx, [[18, 32], [17, 22], [19, 12]], C.ink, 6);
  line(ctx, [[18, 32], [17, 22], [19, 12]], C.leaf, 2.6);
  for (const [x, y, l, a, c] of [[18, 22, 16, -2.75, C.leaf], [18, 18, 16, -0.45, C.leaf], [19, 14, 11, -1.75, C.leafLight]]) {
    leaf(ctx, x, y, l + 2, a, l * 0.55, C.ink);
    leaf(ctx, x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, l - 1.5, a, l * 0.38, c);
  }
}

function water(ctx, i) {
  // Cor chapada: células vizinhas formam uma superfície contínua.
  rect(ctx, 0, 0, 52, 52, 0x2a9cb4);
  const shift = i * 13;
  for (const [x, y, w] of [[4, 11, 16], [30, 25, 14], [12, 40, 18], [40, 47, 8], [38, 7, 9]]) {
    for (const dx of [-52, 0, 52]) {
      const px = ((x + shift) % 52) + dx;
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.quadraticCurveTo(px + w / 2, y - 4, px + w, y);
      stroke(ctx, rgb(0xc8fff4, 0.34), 1.8);
      ctx.beginPath();
      ctx.moveTo(px + 2, y + 3);
      ctx.quadraticCurveTo(px + w / 2, y, px + w - 2, y + 3);
      stroke(ctx, rgb(C.seaDark, 0.3), 1.6);
    }
  }
  rect(ctx, 0, 0, 52, 1, rgb(0xffffff, 0.12));
  rect(ctx, 0, 0, 1, 52, rgb(0xffffff, 0.12));
}

function rock(ctx) {
  ellipse(ctx, 26, 34, 24, 14);
  stroke(ctx, rgb(C.foam, 0.8), 2.5);
  const shape = [[6, 36], [8, 22], [17, 11], [30, 7], [41, 15], [46, 28], [44, 39], [28, 44], [14, 43]];
  blob(ctx, shape);
  inked(ctx, lin(ctx, 10, 8, 42, 44, [[0, 0xb9b2cc], [0.5, C.stone], [1, 0x443c60]]), 2.5);
  poly(ctx, [[13, 21], [20, 13], [30, 11], [27, 21], [17, 25]]);
  fill(ctx, rgb(0xe6e0f4, 0.6));
  line(ctx, [[30, 12], [32, 24], [42, 30]], rgb(C.ink, 0.45), 1.8);
  for (const [x, y, r] of [[36, 13, 4], [41, 18, 3], [31, 10, 3]]) {
    ellipse(ctx, x, y, r, r * 0.8);
    fill(ctx, C.leaf);
  }
}

function lily(ctx) {
  const pad = (r) => {
    ctx.beginPath();
    ctx.moveTo(26, 26);
    ctx.arc(26, 26, r, -0.35, TAU - 0.85);
    ctx.closePath();
  };
  pad(22);
  inked(ctx, 0x2f7a3e, 2);
  pad(18);
  fill(ctx, rad(ctx, 20, 20, 2, 24, [[0, C.leafLight], [1, C.leaf]]));
  stroke(ctx, rgb(0xc8f08a, 0.9), 1.5);
  for (let a = 0.3; a < 5.2; a += 0.7) line(ctx, [[26, 26], [26 + Math.cos(a) * 17, 26 + Math.sin(a) * 17]], rgb(C.leafDark, 0.55), 1.4);
  for (let k = 0; k < 7; k++) leaf(ctx, 20, 33, 10, (k * TAU) / 7, 4, C.ink);
  for (let k = 0; k < 7; k++) leaf(ctx, 20, 33, 8, (k * TAU) / 7, 3, 0xffffff);
  ellipse(ctx, 20, 33, 2.6);
  fill(ctx, C.gold);
}

function flower(ctx) {
  for (const a of [0.55, 2.6]) {
    leaf(ctx, 20, 22, 19, a, 9, C.ink);
    leaf(ctx, 20, 22, 16.5, a, 6.5, C.leaf);
  }
  const petals = (r, style, edge) => {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * TAU) / 6 - Math.PI / 2;
      ctx.moveTo(20 + Math.cos(a) * r + r * 0.68, 20 + Math.sin(a) * r);
      ctx.arc(20 + Math.cos(a) * r, 20 + Math.sin(a) * r, r * 0.68, 0, TAU);
    }
    if (edge) stroke(ctx, C.ink, edge);
    fill(ctx, style);
  };
  petals(9.5, 0xff72b0, 5);
  petals(5.5, 0xffc4dc);
  ellipse(ctx, 20, 20, 6);
  inked(ctx, C.gold, 1.5);
  ellipse(ctx, 18, 18, 2);
  fill(ctx, 0xfff2b0);
}

function ring(ctx) {
  ellipse(ctx, 26, 26, 20);
  stroke(ctx, C.ink, 11);
  stroke(ctx, C.gold, 6.5);
  ellipse(ctx, 26, 26, 20);
  ctx.setLineDash([7, 8.7]);
  stroke(ctx, C.paper, 4);
  ctx.setLineDash([]);
  ellipse(ctx, 26, 26, 11);
  stroke(ctx, rgb(C.paper, 0.85), 2.5);
  for (const a of [0, 1, 2, 3]) {
    ctx.save();
    ctx.translate(26, 26);
    ctx.rotate((a * Math.PI) / 2);
    poly(ctx, [[0, -12], [4.5, -18], [-4.5, -18]]);
    inked(ctx, C.coral, 1);
    ctx.restore();
  }
}

// Vista de cima, centrada em (24,24) para girar sem saltar.
function canoe(ctx) {
  const hull = () => {
    ctx.beginPath();
    ctx.moveTo(45, 24);
    ctx.bezierCurveTo(36, 10, 15, 9, 4, 18);
    ctx.quadraticCurveTo(3, 24, 4, 30);
    ctx.bezierCurveTo(15, 39, 36, 38, 45, 24);
    ctx.closePath();
  };
  ellipse(ctx, 23, 26, 21, 15);
  fill(ctx, rgb(0x0b3548, 0.28));
  hull();
  inked(ctx, lin(ctx, 0, 11, 0, 37, [[0, 0xd28a4a], [0.5, C.wood], [1, 0x5a3220]]), 2.5);
  ctx.beginPath();
  ctx.moveTo(39, 24);
  ctx.bezierCurveTo(32, 15, 16, 14, 9, 20);
  ctx.quadraticCurveTo(8, 24, 9, 28);
  ctx.bezierCurveTo(16, 34, 32, 33, 39, 24);
  ctx.closePath();
  inked(ctx, 0x6b3b24, 1);
  for (const x of [16, 28]) {
    box(ctx, x, 17, 4.5, 14, 2);
    fill(ctx, 0xc99058);
  }
  // Remo dentro do casco.
  line(ctx, [[11, 27], [31, 22]], C.ink, 5);
  line(ctx, [[11, 27], [31, 22]], 0xe8c080, 2.2);
  ellipse(ctx, 33, 21.6, 5.5, 3, -0.25);
  inked(ctx, C.coral, 1);
  poly(ctx, [[40, 20.5], [44.5, 24], [40, 27.5]]);
  fill(ctx, C.gold);
}

// Cor e marca distintas: círculo, triângulo, quadrado, estrela, losango, cruz, dois pontos, anel.
const BLOCKS = [C.coral, 0xf2a900, C.leaf, 0x2f8fe0, C.violet, C.berry, 0x17a99a, 0x8a5a44];
const MARKS = [
  (ctx) => ellipse(ctx, 20, 20, 9),
  (ctx) => poly(ctx, [[20, 9], [31, 29], [9, 29]]),
  (ctx) => box(ctx, 11.5, 11.5, 17, 17, 2),
  (ctx) => star(ctx, 20, 21, 12.5, 5.6),
  (ctx) => poly(ctx, [[20, 7], [31, 20], [20, 33], [9, 20]]),
  (ctx) => poly(ctx, [[16, 9], [24, 9], [24, 16], [31, 16], [31, 24], [24, 24], [24, 31], [16, 31], [16, 24], [9, 24], [9, 16], [16, 16]]),
  (ctx) => {
    ctx.beginPath();
    for (const x of [13, 27]) {
      ctx.moveTo(x + 5.5, 20);
      ctx.arc(x, 20, 5.5, 0, TAU);
    }
  },
  (ctx) => {
    ctx.beginPath();
    ctx.arc(20, 20, 11, 0, TAU);
    ctx.moveTo(25, 20);
    ctx.arc(20, 20, 5, 0, TAU, true);
  }
];

function block(ctx, i) {
  const c = BLOCKS[i];
  box(ctx, 0, 0, 40, 40, 6);
  fill(ctx, C.ink);
  box(ctx, 2, 2, 36, 36, 4.5);
  fill(ctx, c);
  poly(ctx, [[3, 3], [37, 3], [32, 8], [8, 8], [8, 32], [3, 37]]);
  fill(ctx, light(c, 0.4));
  poly(ctx, [[37, 3], [37, 37], [3, 37], [8, 32], [32, 32], [32, 8]]);
  fill(ctx, dark(c, 0.3));
  MARKS[i](ctx);
  stroke(ctx, C.ink, 4);
  fill(ctx, 0xffffff);
}

function gate(ctx, open) {
  const cx = 75;
  const doorway = () => {
    ctx.beginPath();
    ctx.moveTo(30, 190);
    ctx.lineTo(30, 92);
    ctx.arc(cx, 92, 45, Math.PI, TAU);
    ctx.lineTo(120, 190);
    ctx.closePath();
  };
  // Moldura de pedra.
  poly(ctx, [[5, 190], [5, 48], [18, 48], [18, 30], [38, 30], [38, 14], [112, 14], [112, 30], [132, 30], [132, 48], [145, 48], [145, 190]]);
  inked(ctx, lin(ctx, 0, 14, 150, 190, [[0, 0xb4a8d0], [0.5, C.stone], [1, C.stoneDark]]), 3);
  for (const y of [72, 100, 128, 156]) {
    line(ctx, [[8, y], [28, y]], rgb(C.ink, 0.45), 2);
    line(ctx, [[122, y], [142, y]], rgb(C.ink, 0.45), 2);
  }
  line(ctx, [[20, 50], [130, 50]], rgb(C.ink, 0.35), 2);
  star(ctx, cx, 31, 14, 8, 8);
  inked(ctx, C.gold, 1.5);
  ellipse(ctx, cx, 31, 5);
  fill(ctx, open ? 0xffffff : C.goldDark);
  doorway();
  if (!open) {
    inked(ctx, lin(ctx, 30, 0, 120, 0, [[0, 0xffe27a], [0.5, C.gold], [1, C.goldDark]]), 2.5);
    ctx.save();
    ctx.clip();
    line(ctx, [[cx, 40], [cx, 190]], C.ink, 3.5);
    for (const x0 of [37, 82]) {
      for (const y of [98, 146]) {
        box(ctx, x0, y, 31, 40, 4);
        stroke(ctx, rgb(C.woodDark, 0.8), 2.5);
        star(ctx, x0 + 15.5, y + 20, 10, 4.5, 4);
        fill(ctx, rgb(0xfff2b0, 0.85));
      }
    }
    ctx.restore();
    for (const x of [66, 84]) {
      ellipse(ctx, x, 141, 5);
      inked(ctx, C.wood, 1.2);
    }
    return;
  }
  // Aberto: vão transparente e folhas recolhidas.
  stroke(ctx, C.ink, 5);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  doorway();
  fill(ctx, '#000');
  ctx.restore();
  doorway();
  stroke(ctx, rgb(0xfff2b0, 0.9), 2);
  for (const [x, s] of [[30, 1], [120, -1]]) {
    poly(ctx, [[x, 70], [x + 13 * s, 84], [x + 13 * s, 178], [x, 190]]);
    inked(ctx, C.goldDark, 2);
    line(ctx, [[x + 7 * s, 92], [x + 7 * s, 170]], C.gold, 3);
  }
}

function mapNode(ctx, i) {
  ellipse(ctx, 28, 31, 24);
  fill(ctx, rgb(C.ink, 0.35));
  if (i === 2) {
    star(ctx, 28, 28, 25.8, 22, 12);
    inked(ctx, C.gold, 1.5);
  }
  const base = [C.stone, C.gold, C.ok][i];
  ellipse(ctx, 28, 27, i === 2 ? 20 : 23);
  inked(ctx, lin(ctx, 10, 8, 46, 48, [[0, light(base, 0.35)], [0.55, base], [1, dark(base, 0.3)]]), 2.5);
  ellipse(ctx, 28, 27, i === 2 ? 16 : 18);
  stroke(ctx, rgb(0xffffff, 0.5), 2);
  if (i === 0) {
    ctx.beginPath();
    ctx.moveTo(21, 27);
    ctx.lineTo(21, 22);
    ctx.arc(28, 22, 7, Math.PI, TAU);
    ctx.lineTo(35, 27);
    stroke(ctx, C.ink, 7);
    stroke(ctx, C.paper, 3);
    box(ctx, 17, 25, 22, 17, 4);
    inked(ctx, C.paper, 2);
    ellipse(ctx, 28, 32, 3);
    fill(ctx, C.ink);
    rect(ctx, 26.8, 33, 2.4, 5, C.ink);
  } else if (i === 1) {
    line(ctx, [[21, 41], [21, 13]], C.ink, 5);
    poly(ctx, [[23, 13], [42, 19], [23, 28]]);
    inked(ctx, C.coral, 2);
    line(ctx, [[15, 42], [28, 42]], C.ink, 4);
  } else {
    line(ctx, [[18, 27], [25, 35], [39, 19]], C.ink, 10);
    line(ctx, [[18, 27], [25, 35], [39, 19]], 0xffffff, 5);
  }
}

function pDot(ctx) {
  ellipse(ctx, 8, 8, 7.5);
  fill(ctx, rad(ctx, 8, 8, 0, 7.5, [[0, 0xffffff], [0.55, 0xffffff], [1, 0xffffff, 0]]));
}

function pStar(ctx) {
  star(ctx, 8, 8.6, 8, 3.8);
  fill(ctx, 0xffffff);
}

function pLeaf(ctx) {
  leaf(ctx, 1, 14, 18, -0.75, 7.5, C.leafDark);
  leaf(ctx, 2, 13, 15.5, -0.75, 5.5, C.leafLight);
  line(ctx, [[2, 13], [12, 4]], C.leafDark, 1);
}

function pConfetti(ctx) {
  poly(ctx, [[2, 6], [12, 2], [14, 10], [4, 14]]);
  fill(ctx, 0xffffff);
}

const PROPS = [
  ['ship', 260, 220, 1, ship], ['palm', 130, 190, 1, palmTree], ['bush', 90, 50, 1, bush], ['crate', 48, 48, 1, crate], ['log', 110, 26, 1, log],
  ['sign', 64, 64, 1, sign], ['basket', 56, 48, 1, basket], ['splat', 26, 18, 1, splat], ['drop', 8, 12, 1, drop], ['island', 160, 120, 1, island],
  ['option', 70, 34, 1, option], ['sapling', 36, 40, 1, sapling], ['water', 52, 52, 2, water], ['rock', 52, 52, 1, rock], ['lily', 52, 52, 1, lily],
  ['flower', 40, 40, 1, flower], ['ring', 52, 52, 1, ring], ['canoe', 48, 48, 1, canoe], ['block', 40, 40, 8, block], ['gate', 150, 190, 2, gate],
  ['map-node', 56, 56, 3, mapNode], ['p-dot', 16, 16, 1, pDot], ['p-star', 16, 16, 1, pStar], ['p-leaf', 16, 16, 1, pLeaf], ['p-confetti', 16, 16, 1, pConfetti]
];

export function bakeProps(scene) {
  for (const [key, w, h, frames, draw] of PROPS) bake(scene, key, w, h, frames, draw);
}
