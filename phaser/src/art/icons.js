// Ícones 40x40 (design.md §7): desenho branco, traço grosso e uniforme com contorno ink.
import { C } from '../constants.js';
import { bake, ellipse, fill, inked, poly, rgb, stroke, TAU } from './scenery.js';

const W = 0xffffff;
const GREY = 0x8b86a3;

/** Forma cheia: contorno de 3 px por fora. */
const solid = (ctx, color = W) => inked(ctx, color, 3);
/** Traço: faixa de `w` px na cor, com 3 px de ink de cada lado. */
function thick(ctx, path, w = 5.5, color = W) {
  path();
  stroke(ctx, C.ink, w + 6);
  stroke(ctx, color, w);
}
const shape = (ctx, pts, color) => {
  poly(ctx, pts);
  solid(ctx, color);
};
const lines = (ctx, ...segments) => () => {
  ctx.beginPath();
  for (const [first, ...rest] of segments) {
    ctx.moveTo(...first);
    for (const p of rest) ctx.lineTo(...p);
  }
};
const round = (ctx, x, y, w, h, r, color) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  solid(ctx, color);
};
const starPath = (ctx, x, y, R, r) => poly(ctx, Array.from({ length: 10 }, (_, i) => {
  const a = (i * Math.PI) / 5 - Math.PI / 2;
  const k = i % 2 ? r : R;
  return [x + Math.cos(a) * k, y + Math.sin(a) * k];
}));
const mirrored = (ctx, draw) => {
  ctx.save();
  ctx.translate(40, 0);
  ctx.scale(-1, 1);
  draw(ctx);
  ctx.restore();
};

const turnr = (ctx) => {
  thick(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(11, 33);
    ctx.lineTo(11, 22);
    ctx.quadraticCurveTo(11, 14, 19, 14);
    ctx.lineTo(23, 14);
  }, 6);
  shape(ctx, [[22, 5], [36, 14], [22, 23]]);
};

function bulb(ctx, on) {
  if (on) {
    for (const [a, b] of [[[20, 4.5], [20, 5]], [[7, 8], [8.5, 9.5]], [[33, 8], [31.5, 9.5]]]) thick(ctx, lines(ctx, [a, b]), 2.4, C.gold);
    ctx.translate(20 * 0.14, 37 * 0.14);
    ctx.scale(0.86, 0.86);
  }
  ctx.beginPath();
  ctx.moveTo(15, 28);
  ctx.bezierCurveTo(15, 24, 9, 22, 9, 15);
  ctx.bezierCurveTo(9, 1, 31, 1, 31, 15);
  ctx.bezierCurveTo(31, 22, 25, 24, 25, 28);
  ctx.closePath();
  solid(ctx, on ? C.gold : 0x5c5675);
  if (on) {
    ellipse(ctx, 15, 11, 3, 4.5, 0.6);
    fill(ctx, rgb(W, 0.85));
  }
  lines(ctx, [[17, 27], [16, 16], [20, 20], [24, 16], [23, 27]])();
  stroke(ctx, on ? C.goldDark : GREY, 2);
  round(ctx, 14, 27.5, 12, 8, 3, on ? 0xd9d2ea : GREY);
  lines(ctx, [[14, 31.5], [26, 31.5]])();
  stroke(ctx, C.ink, 1.6);
}

const DRAW = {
  play: (ctx) => shape(ctx, [[11, 6], [34, 20], [11, 34]]),
  pause: (ctx) => {
    round(ctx, 8, 7, 9, 26, 3);
    round(ctx, 23, 7, 9, 26, 3);
  },
  home: (ctx) => {
    shape(ctx, [[9, 18], [31, 18], [31, 35], [9, 35]]);
    ctx.beginPath();
    ctx.rect(16, 24, 8, 11);
    fill(ctx, C.ink);
    shape(ctx, [[20, 5], [36, 20], [32.5, 23], [20, 12], [7.5, 23], [4, 20]]);
  },
  gear: (ctx) => {
    const pts = [];
    for (let k = 0; k < 8; k++) {
      for (const [da, r] of [[-0.25, 12], [-0.16, 16.5], [0.16, 16.5], [0.25, 12]]) pts.push([20 + Math.cos((k * TAU) / 8 + da) * r, 20 + Math.sin((k * TAU) / 8 + da) * r]);
    }
    shape(ctx, pts);
    ellipse(ctx, 20, 20, 5.5);
    fill(ctx, C.ink);
  },
  help: (ctx) => {
    thick(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(12, 13);
      ctx.bezierCurveTo(12, 3, 29, 3, 29, 13);
      ctx.bezierCurveTo(29, 19, 20, 19, 20, 25);
    }, 6);
    ellipse(ctx, 20, 33.5, 3.8);
    solid(ctx);
  },
  music: (ctx) => {
    thick(ctx, lines(ctx, [[15, 29], [15, 10], [32, 6], [32, 25]]), 4);
    ellipse(ctx, 11, 30, 5.5, 4.6, -0.35);
    solid(ctx);
    ellipse(ctx, 28, 26, 5.5, 4.6, -0.35);
    solid(ctx);
  },
  sound: (ctx) => {
    shape(ctx, [[5, 15], [11, 15], [20, 7], [20, 33], [11, 25], [5, 25]]);
    for (const r of [6, 12]) thick(ctx, () => { ctx.beginPath(); ctx.arc(22, 20, r, -0.85, 0.85); }, 3);
  },
  // Voltar: seta com cauda curva, diferente do triângulo "left".
  back: (ctx) => {
    thick(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(15, 14);
      ctx.lineTo(24, 14);
      ctx.bezierCurveTo(36, 14, 36, 31, 24, 31);
      ctx.lineTo(16, 31);
    }, 6);
    shape(ctx, [[17, 4], [4, 14], [17, 24]]);
  },
  retry: (ctx) => {
    thick(ctx, () => { ctx.beginPath(); ctx.arc(20, 21, 12, -0.15, Math.PI * 1.55); }, 5.5);
    shape(ctx, [[20, 1], [32, 9], [20, 18]]);
  },
  left: (ctx) => shape(ctx, [[29, 6], [6, 20], [29, 34]]),
  right: (ctx) => shape(ctx, [[11, 6], [34, 20], [11, 34]]),
  jump: (ctx) => shape(ctx, [[20, 4], [35, 20], [26, 20], [26, 35], [14, 35], [14, 20], [5, 20]]),
  star: (ctx) => {
    starPath(ctx, 20, 21.5, 17.5, 8.4);
    solid(ctx, C.gold);
    poly(ctx, [[20, 4], [20, 21], [15, 15]]);
    fill(ctx, rgb(W, 0.7));
    starPath(ctx, 20, 21.5, 7, 3.4);
    fill(ctx, 0xffe27a);
  },
  'star-off': (ctx) => {
    starPath(ctx, 20, 21.5, 17.5, 8.4);
    solid(ctx, 0x5c5675);
    starPath(ctx, 20, 21.5, 9, 4.4);
    fill(ctx, C.ink);
  },
  bulb: (ctx) => bulb(ctx, true),
  'bulb-off': (ctx) => bulb(ctx, false),
  crab: (ctx) => {
    for (const s of [-1, 1]) {
      for (const [x1, y1, x2, y2] of [[10, 25, 17, 24], [10, 28, 16, 31], [8, 31, 12, 35]]) thick(ctx, lines(ctx, [[20 + s * x1, y1], [20 + s * x2, y2]]), 2, C.coral);
      thick(ctx, lines(ctx, [[20 + s * 8, 23], [20 + s * 13, 16]]), 3, C.coral);
      const cx = 20 + s * 12.5;
      ctx.beginPath();
      ctx.moveTo(cx, 10);
      ctx.arc(cx, 10, 6.5, -Math.PI / 2 + s * 0.45 + 0.5, -Math.PI / 2 + s * 0.45 - 0.5 + TAU);
      ctx.closePath();
      solid(ctx, C.coral);
    }
    ellipse(ctx, 20, 26, 12, 9);
    solid(ctx, C.coral);
    ellipse(ctx, 15, 23, 3, 2, -0.5);
    fill(ctx, rgb(W, 0.5));
    for (const x of [16, 24]) {
      ellipse(ctx, x, 17, 3.6);
      inked(ctx, W, 1.5);
      ellipse(ctx, x, 17.4, 1.8);
      fill(ctx, C.ink);
    }
    ctx.beginPath();
    ctx.arc(20, 26, 4, 0.3, Math.PI - 0.3);
    stroke(ctx, C.ink, 1.8);
  },
  lock: (ctx) => {
    thick(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(12, 20);
      ctx.lineTo(12, 14);
      ctx.arc(20, 14, 8, Math.PI, TAU);
      ctx.lineTo(28, 20);
    }, 4.5);
    round(ctx, 7, 18, 26, 18, 4);
    ellipse(ctx, 20, 25, 3.5);
    fill(ctx, C.ink);
    poly(ctx, [[18, 26], [22, 26], [23, 32], [17, 32]]);
    fill(ctx, C.ink);
  },
  check: (ctx) => thick(ctx, lines(ctx, [[7, 21], [16, 30], [33, 10]]), 7),
  cross: (ctx) => thick(ctx, lines(ctx, [[9, 9], [31, 31]], [[31, 9], [9, 31]]), 7),
  forward: (ctx) => {
    shape(ctx, [[20, 8], [35, 20], [20, 32]]);
    shape(ctx, [[5, 8], [20, 20], [5, 32]]);
  },
  turnl: (ctx) => mirrored(ctx, turnr),
  turnr,
  x3: (ctx) => {
    thick(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(6, 10);
      ctx.bezierCurveTo(20, 3, 23, 18, 11, 20);
      ctx.bezierCurveTo(25, 20, 22, 37, 5, 30);
    }, 5);
    thick(ctx, lines(ctx, [[25, 17], [35, 28]], [[35, 17], [25, 28]]), 4);
  },
  // Girar: duas setas em círculo (retry tem uma só).
  rotate: (ctx) => {
    for (const turn of [0, Math.PI]) {
      ctx.save();
      ctx.translate(20, 20);
      ctx.rotate(turn);
      thick(ctx, () => { ctx.beginPath(); ctx.arc(0, 0, 12.5, Math.PI * 1.1, Math.PI * 1.72); }, 5);
      shape(ctx, [[4, -17], [15, -6], [1, -3]]);
      ctx.restore();
    }
  },
  // Dica: lupa, para não confundir com a lâmpada de vidas nem com a ajuda.
  hint: (ctx) => {
    thick(ctx, lines(ctx, [[25, 25], [33, 33]]), 6.5);
    ellipse(ctx, 17, 17, 11.5);
    solid(ctx);
    ellipse(ctx, 17, 17, 7);
    inked(ctx, 0x8fe0f4, 1);
    ctx.beginPath();
    ctx.arc(17, 17, 4.2, Math.PI * 1.05, Math.PI * 1.55);
    stroke(ctx, W, 2.2);
  },
  trash: (ctx) => {
    thick(ctx, lines(ctx, [[16, 10], [16, 6], [24, 6], [24, 10]]), 3);
    shape(ctx, [[10, 13], [30, 13], [28, 36], [12, 36]]);
    lines(ctx, [[16, 18], [16.5, 31]], [[24, 18], [23.5, 31]])();
    stroke(ctx, C.ink, 3);
    round(ctx, 6, 9, 28, 6, 3);
  }
};

// Ícones cujo desenho passaria da borda são reduzidos em torno do centro.
const SHRINK = { rotate: 0.9, crab: 0.85, retry: 0.9, help: 0.92, x3: 0.9 };

export function bakeIcons(scene) {
  for (const [name, draw] of Object.entries(DRAW)) {
    const k = SHRINK[name] ?? 1;
    bake(scene, `icon-${name}`, 40, 40, 1, (ctx) => {
      ctx.translate(20 * (1 - k), 20 * (1 - k));
      ctx.scale(k, k);
      draw(ctx);
    });
  }
}
