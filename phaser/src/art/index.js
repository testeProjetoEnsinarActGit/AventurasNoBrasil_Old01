// Carrega os módulos de arte (carga tolerante), gera as texturas e cria as animações.
import { C, css } from '../constants.js';
import { applyFrames, texScale } from './bake.js';
import { ANIMS, TEXTURES } from './manifest.js';
import { missingTextures, reportFailure } from '../core/test-hook.js';

export const missing = missingTextures;

// ---------- Desenhos provisórios (canvas 2D), usados enquanto a arte final não existe ----------
const ICON_FILL = { 'icon-star': 'gold', 'icon-bulb': 'gold', 'icon-crab': 'coral', 'icon-star-off': 'stone', 'icon-bulb-off': 'stone' };

function path(ctx, points, close = true) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
}

const circle = (ctx, x, y, r) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
};

function solid(ctx, fill, ink) {
  ctx.lineWidth = 5;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, ink, color = '#ffffff') {
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.stroke();
}

function icon(ctx, key, css, C) {
  const ink = css(C.ink);
  const fill = css(C[ICON_FILL[key] ?? 'white']);
  ctx.lineJoin = 'round';
  const name = key.slice(5);
  const triangle = (pts) => {
    path(ctx, pts);
    solid(ctx, fill, ink);
  };
  switch (name) {
    case 'play': return triangle([[12, 7], [33, 20], [12, 33]]);
    case 'pause':
      ctx.beginPath();
      ctx.rect(9, 8, 8, 24);
      ctx.rect(23, 8, 8, 24);
      return solid(ctx, fill, ink);
    case 'left': return triangle([[28, 7], [7, 20], [28, 33]]);
    case 'right': return triangle([[12, 7], [33, 20], [12, 33]]);
    case 'jump': return triangle([[20, 5], [34, 21], [25, 21], [25, 34], [15, 34], [15, 21], [6, 21]]);
    case 'forward': return triangle([[6, 8], [20, 20], [20, 8], [35, 20], [20, 32], [20, 20], [6, 32]]);
    case 'back': return triangle([[5, 20], [20, 6], [20, 14], [35, 14], [35, 26], [20, 26], [20, 34]]);
    case 'home': return triangle([[20, 5], [36, 20], [31, 20], [31, 34], [9, 34], [9, 20], [4, 20]]);
    case 'star':
    case 'star-off':
      return triangle(Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 ? 8 : 17;
        return [20 + Math.cos(a) * r, 21 + Math.sin(a) * r];
      }));
    case 'bulb':
    case 'bulb-off':
      circle(ctx, 20, 17, 12);
      solid(ctx, fill, ink);
      ctx.beginPath();
      ctx.rect(15, 28, 10, 7);
      return solid(ctx, css(C.stone), ink);
    case 'check':
      path(ctx, [[8, 21], [17, 30], [33, 11]], false);
      return line(ctx, ink);
    case 'cross':
      ctx.beginPath();
      ctx.moveTo(10, 10); ctx.lineTo(30, 30); ctx.moveTo(30, 10); ctx.lineTo(10, 30);
      return line(ctx, ink);
    case 'lock':
      ctx.beginPath();
      ctx.arc(20, 17, 8, Math.PI, 0);
      line(ctx, ink);
      ctx.beginPath();
      ctx.rect(9, 18, 22, 17);
      return solid(ctx, fill, ink);
    case 'turnl':
    case 'turnr':
    case 'retry':
    case 'rotate': {
      if (name === 'turnl') { ctx.translate(40, 0); ctx.scale(-1, 1); }
      ctx.beginPath();
      ctx.arc(20, 21, 12, Math.PI * 0.15, Math.PI * 1.65);
      line(ctx, ink);
      return triangle([[22, 3], [33, 11], [21, 16]]);
    }
    case 'music':
      ctx.beginPath();
      ctx.moveTo(15, 29); ctx.lineTo(15, 9); ctx.lineTo(31, 6); ctx.lineTo(31, 26);
      line(ctx, ink);
      circle(ctx, 11, 30, 5); solid(ctx, fill, ink);
      circle(ctx, 27, 27, 5); return solid(ctx, fill, ink);
    case 'sound':
      triangle([[6, 15], [13, 15], [22, 7], [22, 33], [13, 25], [6, 25]]);
      ctx.beginPath();
      ctx.arc(23, 20, 10, -0.9, 0.9);
      return line(ctx, ink);
    case 'gear':
      triangle(Array.from({ length: 24 }, (_, i) => {
        const a = (i * Math.PI) / 12;
        const r = i % 3 === 2 ? 11 : 16;
        return [20 + Math.cos(a) * r, 20 + Math.sin(a) * r];
      }));
      circle(ctx, 20, 20, 5);
      ctx.fillStyle = ink;
      return ctx.fill();
    case 'trash':
      ctx.beginPath();
      ctx.rect(11, 13, 18, 21);
      solid(ctx, fill, ink);
      ctx.beginPath();
      ctx.moveTo(8, 9); ctx.lineTo(32, 9); ctx.moveTo(16, 6); ctx.lineTo(24, 6);
      return line(ctx, ink);
    case 'crab':
      circle(ctx, 9, 12, 5); solid(ctx, fill, ink);
      circle(ctx, 31, 12, 5); solid(ctx, fill, ink);
      ctx.beginPath();
      ctx.ellipse(20, 25, 13, 9, 0, 0, Math.PI * 2);
      return solid(ctx, fill, ink);
    default: {
      // help, hint e x3: texto dentro do ícone
      ctx.font = `bold ${name === 'x3' ? 22 : 30}px "Trebuchet MS", Verdana, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const glyph = { help: '?', hint: '!', x3: '3×' }[name] ?? '?';
      ctx.lineWidth = 5;
      ctx.strokeStyle = ink;
      ctx.strokeText(glyph, 20, 22);
      ctx.fillStyle = fill;
      ctx.fillText(glyph, 20, 22);
    }
  }
}

const SKIES = { 'sky-day': ['sky', 'skyLight'], 'sky-dusk': ['violet', 'dusk'], 'sky-night': ['night', 'violet'] };
const SCREENS = { riverbank: ['leaf', 'sea'], temple: ['night', 'stoneDark'], 'map-bg': ['paper', 'sand'], deck: ['sky', 'wood'] };
// Silhuetas que repetem na horizontal: [cor, altura da base, amplitude, repetições]
const RIDGES = { hills: ['leafLight', 0.55, 0.3, 4], mountains: ['stoneDark', 0.5, 0.4, 3], jungle: ['leafDark', 0.45, 0.2, 11], palms: ['leaf', 0.6, 0.3, 7], city: ['gold', 0.5, 0.3, 6] };
const PARTICLES = ['p-dot', 'p-star', 'p-leaf', 'p-confetti'];
const BLOCKS = ['coral', 'gold', 'leaf', 'sea', 'violet', 'berry', 'leafLight', 'dusk'];
const SHAPES = {
  crate: 'wood', log: 'woodDark', island: 'stone', option: 'stone', rock: 'stoneDark', ring: 'gold', flower: 'berry',
  lily: 'leaf', bush: 'leaf', sapling: 'leafLight', basket: 'sandDark', ship: 'wood', palm: 'leafDark', sign: 'sand',
  canoe: 'woodDark', splat: 'white', drop: 'white', gate: 'goldDark', 'map-node': 'gold', crab: 'coral', bird: 'berry',
  whirlwind: 'skyLight', boto: 'coral', mula: 'woodDark', boitata: 'dusk'
};
const PEOPLE = { cirilo: 'berry', taina: 'leafDark', woodcutter: 'coral', curupira: 'leaf', saci: 'bad', iara: 'sea' };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function face(ctx, x, y, r, ink, open) {
  ctx.fillStyle = ink;
  circle(ctx, x - r * 0.35, y - r * 0.1, r * 0.13); ctx.fill();
  circle(ctx, x + r * 0.35, y - r * 0.1, r * 0.13); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.4, r * 0.28, open ? r * 0.22 : r * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlaceholder(ctx, key, w, h, i, css, C) {
  const ink = css(C.ink);
  if (key.startsWith('icon-')) return icon(ctx, key, css, C);
  if (SKIES[key] || SCREENS[key]) {
    const [a, b] = SKIES[key] ?? SCREENS[key];
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, css(C[a]));
    g.addColorStop(1, css(C[b]));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (RIDGES[key]) {
    const [color, base, amp, n] = RIDGES[key];
    ctx.fillStyle = css(C[color]);
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 2) ctx.lineTo(x, h * (1 - base) - h * amp * Math.abs(Math.sin((x / w) * Math.PI * n)) + h * 0.15);
    ctx.lineTo(w, h);
    ctx.fill();
    return;
  }
  if (key === 'clouds' || key === 'mist') {
    ctx.fillStyle = key === 'mist' ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.9)';
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.ellipse(90 + k * 170, h * (k % 2 ? 0.4 : 0.6), 62, h * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (key === 'sea-far' || key === 'wave' || key === 'water' || key === 'sand') {
    ctx.fillStyle = css(C[key === 'sand' ? 'sand' : key === 'wave' ? 'sea' : 'seaDark']);
    ctx.fillRect(0, key === 'wave' ? 10 : 0, w, h);
    ctx.fillStyle = css(C[key === 'sand' ? 'sandDark' : 'foam']);
    for (let x = 8 + i * 6; x < w; x += 32) {
      circle(ctx, x, key === 'wave' ? 10 : 14, key === 'wave' ? 7 : 3);
      ctx.fill();
    }
    return;
  }
  if (PARTICLES.includes(key)) {
    ctx.fillStyle = key === 'p-leaf' ? css(C.leaf) : '#ffffff';
    if (key === 'p-confetti') ctx.fillRect(3, 5, 10, 6);
    else {
      circle(ctx, 8, 8, 6);
      ctx.fill();
    }
    return;
  }

  ctx.lineWidth = 3;
  ctx.strokeStyle = ink;
  if (key.startsWith('portrait-')) {
    const who = key.slice(9);
    ctx.fillStyle = css(C[PEOPLE[who] ?? 'dusk']);
    circle(ctx, w / 2, h / 2 - 6, 36); ctx.fill(); ctx.stroke();
    ctx.fillStyle = css(C.sand);
    circle(ctx, w / 2, h / 2 + 6, 28); ctx.fill(); ctx.stroke();
    return face(ctx, w / 2, h / 2 + 6, 28, ink, i === 1);
  }
  if (PEOPLE[key]) {
    const bob = i % 2 ? 1 : 0;
    const stride = key === 'cirilo' && i >= 2 && i <= 7 ? Math.sin(((i - 2) / 6) * Math.PI * 2) * 8 : 0;
    ctx.fillStyle = css(C.woodDark);
    ctx.fillRect(w / 2 - 12 + stride, h - 18, 9, 16);
    ctx.fillRect(w / 2 + 3 - stride, h - 18, 9, 16);
    ctx.fillStyle = css(C[PEOPLE[key]]);
    roundRect(ctx, w / 2 - 17, h - 48 + bob, 34, 34, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = css(C.sand);
    circle(ctx, w / 2 + 2, h - 58 + bob, 17); ctx.fill(); ctx.stroke();
    ctx.fillStyle = css(C[PEOPLE[key]]);
    roundRect(ctx, w / 2 - 20, h - 78 + bob, 44, 10, 5); ctx.fill(); ctx.stroke();
    return face(ctx, w / 2 + 5, h - 56 + bob, 17, ink, i === 3 || i === 10);
  }

  const color = key === 'block' ? BLOCKS[i] : SHAPES[key] ?? 'stone';
  ctx.fillStyle = css(C[color]);
  const top = ['crate', 'log', 'island', 'option', 'block'].includes(key) ? 0 : 3;
  const radius = ['ring', 'flower', 'lily', 'rock', 'map-node', 'whirlwind'].includes(key) ? Math.min(w, h) / 2 - 2 : Math.min(10, h / 3);
  roundRect(ctx, 2, top + 1, w - 4, h - top - 3, radius);
  ctx.fill();
  ctx.stroke();
  if (key === 'island') {
    ctx.fillStyle = css(C.leaf);
    ctx.fillRect(4, 2, w - 8, 18);
  }
  if (key === 'gate' && i === 1) {
    ctx.fillStyle = css(C.night);
    ctx.fillRect(30, 40, w - 60, h - 44);
  }
  if (key === 'block' || key === 'map-node') {
    ctx.fillStyle = '#ffffff';
    for (let k = 0; k <= i % 3; k++) {
      circle(ctx, w / 2 - (i % 3) * 5 + k * 10, h / 2, 3);
      ctx.fill();
    }
  }
  if (['crab', 'bird', 'boto', 'mula', 'boitata', 'whirlwind'].includes(key)) face(ctx, w * 0.68, h / 2 - 2 + (i % 2) * 2, Math.min(w, h) * 0.3, ink, i % 2 === 1);
}

// ---------- Carga e geração ----------
const MODULES = [
  ['art/characters.js', 'bakeCharacters', () => import('./characters.js')],
  ['art/creatures.js', 'bakeCreatures', () => import('./creatures.js')],
  ['art/scenery.js', 'bakeScenery', () => import('./scenery.js')],
  ['art/props.js', 'bakeProps', () => import('./props.js')],
  ['art/icons.js', 'bakeIcons', () => import('./icons.js')]
];
const bakers = [];
let loading = null;

export function loadArt() {
  loading ??= Promise.all(MODULES.map(async ([path, fn, load], i) => {
    try {
      const mod = await load();
      if (typeof mod[fn] !== 'function') throw new Error(`${fn} não exportada`);
      bakers[i] = { path, bake: mod[fn] };
    } catch (error) {
      reportFailure(path, error);
    }
  }));
  return loading;
}

function placeholder(scene, key, [w, h, frames]) {
  const S = texScale(scene);
  const canvas = scene.textures.createCanvas(key, w * frames * S, h * S);
  const ctx = canvas.getContext();
  for (let i = 0; i < frames; i++) {
    ctx.save();
    ctx.setTransform(S, 0, 0, S, i * w * S, 0);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    drawPlaceholder(ctx, key, w, h, i, (n) => css(n), C);
    ctx.restore();
  }
  canvas.refresh();
  applyFrames(scene, key, w, h, frames, S);
}

/** Um passo por módulo, mais placeholders e animações. O Boot roda um por frame. */
export function bakeSteps(scene) {
  const steps = bakers.filter(Boolean).map(({ path, bake }) => () => {
    try {
      bake(scene);
    } catch (error) {
      reportFailure(path, error);
    }
  });
  steps.push(() => {
    for (const [key, size] of Object.entries(TEXTURES)) {
      if (scene.textures.exists(key)) continue;
      missing.push(key);
      placeholder(scene, key, size);
    }
  });
  steps.push(() => {
    for (const { key, tex, frames, rate, repeat } of ANIMS) {
      if (scene.anims.exists(key)) continue;
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(tex, { frames }), frameRate: rate, repeat });
    }
  });
  return steps;
}

export function bakeAll(scene) {
  bakeSteps(scene).forEach((step) => step());
}
