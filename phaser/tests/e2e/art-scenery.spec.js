// Galeria da arte de cenário, objetos e ícones (design.md §7, §10, §11).
import { expect, test } from '@playwright/test';
import { expectClean, frames, open, state } from './helpers.js';

test.use({ deviceScaleFactor: 2 }); // capturas em 1708x960, como numa tela grande

const MINE = ['art/scenery.js', 'art/props.js', 'art/icons.js'];
const TILEABLE = ['sky-day', 'sky-dusk', 'sky-night', 'clouds', 'hills', 'sea-far', 'wave', 'palms', 'sand', 'mountains', 'jungle', 'mist', 'city'];
const OTHERS = ['riverbank', 'temple', 'map-bg', 'deck'];
const SOLID_TOP = ['crate', 'log', 'island', 'option', 'sand'];

/** Chaves deste grupo, lidas do manifesto: tudo que não é personagem. */
const myTextures = (page) => page.evaluate(async () => {
  const { TEXTURES } = await import('/src/art/manifest.js');
  const all = Object.entries(TEXTURES);
  return Object.fromEntries(all.slice(all.findIndex(([k]) => k === 'sky-day')));
});

/** Monta uma cena temporária de galeria; items = [tipo, ...args] em coordenadas lógicas. */
async function show(page, items) {
  await page.evaluate((list) => new Promise((done) => {
    const { game } = window.__game;
    for (const s of game.scene.getScenes(false)) {
      if (s.sys.isActive() || s.sys.isPaused()) game.scene.stop(s.sys.settings.key);
    }
    if (game.scene.getScene('Gallery')) game.scene.remove('Gallery');
    game.scene.add('Gallery', {
      create() {
        this.cameras.main.setOrigin(0).setZoom(2).setBackgroundColor('#5b5670');
        for (const [type, ...a] of list) {
          if (type === 'img') {
            const [key, x, y, o = {}] = a;
            const img = this.add.image(x, y, key, o.frame).setOrigin(...(o.origin ?? [0, 0]));
            if (o.size) img.setDisplaySize(o.size, o.size);
            if (o.tint !== undefined) img.setTint(o.tint);
          } else if (type === 'tile') {
            const [key, y, h, offset = 0, x = 0, w = 854] = a;
            this.add.tileSprite(x, y, w, h, key).setOrigin(0).tilePositionX = offset;
          } else if (type === 'box') {
            const [x, y, w, h, color, alpha = 1] = a;
            this.add.rectangle(x, y, w, h, color, alpha).setOrigin(0);
          } else if (type === 'panel') {
            const [x, y, w, h] = a;
            this.add.graphics().fillStyle(0xfff4d6).fillRoundedRect(x, y, w, h, 16).lineStyle(3, 0x2b1d3a).strokeRoundedRect(x, y, w, h, 16);
          } else if (type === 'text') {
            const [x, y, str, size = 14, color = '#ffffff'] = a;
            this.add.text(x, y, str, { fontFamily: 'Verdana', fontSize: `${size}px`, fontStyle: 'bold', color, resolution: 2 }).setOrigin(0.5);
          }
        }
        this.events.once('postupdate', done);
      }
    }, true);
  }), items);
  await frames(page, 3);
}

const shot = (page, testInfo, name) => page.screenshot({ path: testInfo.outputPath(`${name}.png`) });

// ---------- Composições, como as fases usarão ----------
const img = (key, x, y, o) => ['img', key, x, y, o];
const feet = (key, x, y, o = {}) => ['img', key, x, y, { origin: [0.5, 1], ...o }];
const icons3 = [img('icon-bulb', 14, 14, { size: 36 }), img('icon-bulb', 50, 14, { size: 36 }), img('icon-bulb-off', 86, 14, { size: 36 }), img('icon-pause', 802, 12)];

const beach = (sx) => [
  img('sky-day', 0, 0),
  ['tile', 'clouds', 22, 140, sx * 0.1],
  ['tile', 'hills', 150, 160, sx * 0.2],
  ['tile', 'sea-far', 290, 120, sx * 0.3],
  ['tile', 'wave', 322, 40, sx * 0.35],
  ['tile', 'wave', 356, 40, sx * 0.35 + 90],
  ['tile', 'palms', 150, 260, sx * 0.5],
  ['tile', 'sand', 400, 80, sx],
  ...(sx < 200 ? [feet('ship', 130, 404), feet('palm', 420, 402), feet('bush', 520, 402), feet('sign', 620, 400), feet('crate', 760, 400), feet('basket', 690, 400)]
    : [feet('palm', 90, 402), feet('crate', 230, 400), feet('crate', 278, 400), feet('crate', 278, 352), img('log', 380, 320), feet('bush', 500, 402), feet('sapling', 560, 400), img('splat', 600, 380), img('drop', 640, 340), feet('sign', 760, 400)]),
  ['box', 300, 386, 28, 14, 0x2b1d3a, 0], ...icons3,
  ['panel', 252, 66, 350, 44], ['text', 427, 88, 'Junte 6 caranguejos', 20, '#2b1d3a']
];

const abyss = (sx) => [
  img('sky-dusk', 0, 0),
  ['tile', 'mountains', 196, 220, sx * 0.15],
  ['tile', 'jungle', 236, 260, sx * 0.35],
  ['tile', 'mist', 372, 120, sx * 0.6],
  img('island', 40, 320), img('option', 250, 320), img('option', 350, 320), img('island', 470, 320), img('option', 680, 320), img('option', 780, 320),
  ['text', 285, 337, '7', 28, '#2b1d3a'], ['text', 385, 337, '12', 28, '#2b1d3a'], ...icons3,
  ['panel', 327, 408, 200, 46], ['text', 427, 431, '3 + 4 = ?', 26, '#2b1d3a']
];

const cell = (cx, cy) => [30 + cx * 52, 96 + cy * 52];
const river = () => {
  const items = [img('riverbank', 0, 0)];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) items.push(img('water', ...cell(x, y), { frame: 0 }));
  for (const [x, y] of [[3, 0], [5, 1], [2, 2], [5, 3]]) items.push(img('rock', ...cell(x, y)));
  items.push(img('lily', ...cell(0, 1)), img('flower', cell(3, 3)[0] + 6, cell(3, 3)[1] + 6), img('ring', ...cell(3, 2)), img('canoe', cell(1, 3)[0] + 2, cell(1, 3)[1] + 2));
  items.push(['panel', 420, 90, 414, 300], ['text', 627, 116, 'Monte o caminho da canoa', 20, '#2b1d3a']);
  ['turnl', 'forward', 'turnr', 'x3'].forEach((n, i) => items.push(['box', 450 + i * 92, 150, 70, 60, 0x1fa3c4], img(`icon-${n}`, 465 + i * 92, 160)));
  ['hint', 'trash', 'play'].forEach((n, i) => items.push(['box', 460 + i * 130, 300, 70, 56, 0xffc933], img(`icon-${n}`, 475 + i * 130, 308)));
  return [...items, ...icons3];
};

const stairs = () => {
  const items = [img('sky-night', 0, 0), img('temple', 0, 0)];
  const colors = [0, 0, 0, 1, 1, 2];
  let k = 0;
  for (let x = 0; x < 3; x++) for (let h = 0; h <= x; h++) items.push(img('block', 60 + x * 40, 340 - h * 40, { frame: colors[k++] }));
  items.push(['panel', 380, 130, 440, 250]);
  for (let i = 0; i < 8; i++) items.push(img('block', 410 + (i % 4) * 100, 160 + Math.floor(i / 4) * 80, { frame: i }), img('block', 420 + i * 48, 330, { frame: i, size: 20 }));
  return [...items, ...icons3];
};

const menu = (name) => [
  img('sky-day', 0, 0), ['tile', 'clouds', 22, 140, 120], ['tile', 'sea-far', 270, 120, 0], ['tile', 'wave', 320, 40, 20], ['tile', 'wave', 350, 40, 110],
  ['box', 0, 388, 854, 40, 0x1fa3c4], img('deck', 0, 0),
  ...[200, 290, 370].flatMap((y, i) => [['panel', 297, y - 30, 260, 60], ['text', 427, y, ['JOGAR', 'AJUDA', 'AJUSTES'][i], 24, '#2b1d3a']]),
  ['text', 427, 84, name, 40, '#2b1d3a']
];

const victory = () => [
  img('sky-dusk', 0, 0), img('city', 0, 180), img('gate', 120, 290, { frame: 0 }), img('gate', 590, 290, { frame: 1 }),
  ['panel', 277, 30, 300, 60], ['text', 427, 60, 'Vitória!', 30, '#2b1d3a'],
  ...[0, 1, 2].map((i) => img(i < 2 ? 'icon-star' : 'icon-star-off', 367 + i * 40, 100))
];

const map = () => [
  img('map-bg', 0, 0),
  ...[[150, 330, 2], [330, 200, 1], [520, 300, 0], [690, 170, 0]].map(([x, y, f]) => img('map-node', x, y, { frame: f, origin: [0.5, 0.5] })),
  img('icon-back', 16, 16), img('icon-gear', 16, 64)
];

test('texturas do grupo: tamanhos, pixels, topos sólidos, vãos e emendas', async ({ page }) => {
  await open(page, { rs: 2 }); // galerias com zoom 2 e capturas em alta
  const s = await state(page);
  const textures = await myTextures(page);
  const keys = Object.keys(textures);
  expect(keys.length).toBeGreaterThan(60);
  expect(s.loadFailures.filter((f) => MINE.includes(f.module))).toEqual([]);
  expect(s.missingTextures.filter((k) => keys.includes(k))).toEqual([]);

  const report = await page.evaluate(([all, tileable, solidTop]) => {
    const { textures: manager } = window.__game.game;
    const read = (key) => {
      const source = manager.get(key).getSourceImage();
      const canvas = document.createElement('canvas');
      canvas.width = source.width;
      canvas.height = source.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(source, 0, 0);
      return ctx;
    };
    const bad = [];
    for (const [key, [w, h, n]] of Object.entries(all)) {
      const ctx = read(key);
      const S = ctx.canvas.width / (w * n);
      for (let i = 0; i < n; i++) {
        const frame = manager.getFrame(key, n === 1 ? '__BASE' : i);
        if (frame.width !== w || frame.height !== h) bad.push(`${key}#${i} tamanho ${frame.width}x${frame.height}`);
        const data = ctx.getImageData(i * w * S, 0, w * S, h * S).data;
        let painted = 0;
        for (let p = 3; p < data.length; p += 4) if (data[p] > 32) painted++;
        if (painted < w * h * S * S * 0.08) bad.push(`${key}#${i} quase vazio`);
      }
    }
    for (const key of solidTop) {
      const ctx = read(key);
      const width = ctx.canvas.width;
      const row = ctx.getImageData(0, 0, width, 1).data;
      let solid = 0;
      let total = 0;
      for (let x = Math.ceil(width * 0.1); x < width * 0.9; x++, total++) if (row[x * 4 + 3] > 240) solid++;
      if (solid < total) bad.push(`${key} topo vazado (${solid}/${total})`);
    }
    // Bordas que o desenho não deve tocar (senão está cortado).
    const free = (key) => {
      if (key.startsWith('icon-') || ['canoe', 'map-node', 'splat', 'drop', 'rock', 'lily', 'flower', 'ring', 'p-dot', 'p-star', 'p-leaf', 'p-confetti'].includes(key)) return 'tblr';
      return ['ship', 'palm', 'bush', 'sign', 'basket', 'sapling', 'gate'].includes(key) ? 'tlr' : '';
    };
    for (const [key, [w, h, n]] of Object.entries(all)) {
      const sides = free(key);
      if (!sides) continue;
      const ctx = read(key);
      const S = ctx.canvas.width / (w * n);
      for (let i = 0; i < n; i++) {
        const rects = { t: [i * w * S, 0, w * S, 1], b: [i * w * S, h * S - 1, w * S, 1], l: [i * w * S, 0, 1, h * S], r: [(i + 1) * w * S - 1, 0, 1, h * S] };
        for (const side of sides) {
          const data = ctx.getImageData(...rects[side]).data;
          if (data.some((v, p) => p % 4 === 3 && v > 128)) bad.push(`${key}#${i} cortado na borda ${side}`);
        }
      }
    }
    const alpha = (key, x, y) => read(key).getImageData(x * 2, y * 2, 1, 1).data[3];
    if (alpha('deck', 427, 200) !== 0) bad.push('deck deveria ser vazado no meio');
    if (alpha('temple', 427, 30) !== 0) bad.push('temple deveria mostrar o céu no alto');
    if (alpha('gate', 150 + 75, 140) !== 0) bad.push('portão aberto sem vão');
    if (alpha('gate', 75, 140) !== 255) bad.push('portão fechado vazado');
    // Emenda: a diferença entre a última e a primeira coluna não pode destoar das colunas vizinhas.
    for (const key of tileable) {
      const ctx = read(key);
      const { width, height } = ctx.canvas;
      const column = (x) => ctx.getImageData(x, 0, 1, height).data;
      const diff = (a, b) => {
        let sum = 0;
        for (let p = 0; p < a.length; p += 4) {
          const [aa, ab] = [a[p + 3] / 255, b[p + 3] / 255];
          for (let c = 0; c < 3; c++) sum += Math.abs(a[p + c] * aa - b[p + c] * ab);
          sum += Math.abs(a[p + 3] - b[p + 3]);
        }
        return sum / (a.length / 4);
      };
      const seam = diff(column(width - 1), column(0));
      let usual = 0;
      for (let k = 1; k < 40; k++) usual = Math.max(usual, diff(column(Math.floor((width * k) / 40)), column(Math.floor((width * k) / 40) + 1)));
      if (seam > usual + 4) bad.push(`${key} emenda ${seam.toFixed(1)} > ${usual.toFixed(1)}`);
    }
    return bad;
  }, [textures, TILEABLE, SOLID_TOP]);
  expect(report).toEqual([]);
  await expectClean(page);
});

test('galeria: camadas deslocadas em 427 sem emenda', async ({ page }, testInfo) => {
  await open(page, { rs: 2 }); // galerias com zoom 2 e capturas em alta
  const textures = await myTextures(page);
  for (const key of [...TILEABLE, ...OTHERS]) {
    const [w, h] = textures[key];
    const items = key === 'wave' || key === 'sand'
      ? [['tile', key, 180, h, 427]]
      : [['box', 0, 0, 854, 480, 0x6a5f8f], ['tile', key, Math.round((480 - h) / 2), h, 427]];
    await show(page, items);
    await shot(page, testInfo, `camada-${key}`);
  }
  await expectClean(page);
});

test('galeria: composições por fase', async ({ page }, testInfo) => {
  await open(page, { rs: 2 }); // galerias com zoom 2 e capturas em alta
  const scenes = {
    'praia-inicio': beach(0), 'praia-meio': beach(1300), 'praia-fim': beach(2900), 'abismo-inicio': abyss(0), 'abismo-meio': abyss(1900),
    rio: river(), escadaria: stairs(), menu: menu('Aventuras no Brasil'), vitoria: victory(), mapa: map()
  };
  for (const [name, items] of Object.entries(scenes)) {
    await show(page, items);
    await shot(page, testInfo, `fase-${name}`);
  }
  await expectClean(page);
});

test('galeria: objetos ampliados e ícones em 28 px', async ({ page }, testInfo) => {
  await open(page, { rs: 2 }); // galerias com zoom 2 e capturas em alta
  const textures = await myTextures(page);
  const props = Object.entries(textures).filter(([k]) => !k.startsWith('icon-') && ![...TILEABLE, ...OTHERS].includes(k));
  const sheets = [['box', 0, 0, 854, 480, 0x8fc7b8]].map((bg) => [bg]);
  let x = 8;
  let y = 8;
  let row = 0;
  for (const [key, [w, h, n]] of props.filter(([k]) => !k.startsWith('p-'))) {
    for (let i = 0; i < n; i++) {
      if (x + w > 846) {
        x = 8;
        y += row + 14;
        row = 0;
      }
      if (y + h + 12 > 480) {
        sheets.push([sheets[0][0]]);
        x = 8;
        y = 8;
        row = 0;
      }
      sheets.at(-1).push(img(key, x, y, n > 1 ? { frame: i } : undefined), ['text', x + w / 2, y + h + 6, n > 1 ? `${key} ${i}` : key, 7, '#2b1d3a']);
      x += w + 12;
      row = Math.max(row, h);
    }
  }
  // Partículas ampliadas, com o tint usado em burst().
  const tints = [0xffc933, 0xff6b5e, 0x9bdc5a, 0x6fd3f2, 0xc9306b];
  sheets.at(-1).push(['box', 0, 390, 854, 90, 0x2b1d3a]);
  ['p-dot', 'p-star', 'p-leaf', 'p-confetti'].forEach((key, i) => {
    for (let k = 0; k < 4; k++) {
      sheets.at(-1).push(img(key, 12 + i * 210 + k * 46, 412, { size: 40, tint: key === 'p-star' || key === 'p-confetti' ? tints[k] : undefined }));
    }
  });
  for (const [i, sheet] of sheets.entries()) {
    await show(page, sheet);
    await shot(page, testInfo, `objetos-${i + 1}`);
  }

  const names = Object.keys(textures).filter((k) => k.startsWith('icon-'));
  const list = [];
  [0xffc933, 0xfff4d6, 0x6fd3f2, 0x2b1d3a].forEach((color, b) => {
    list.push(['box', 0, b * 70, 854, 70, color]);
    names.forEach((key, i) => list.push(img(key, 6 + (i % 14) * 60, b * 70 + 4 + Math.floor(i / 14) * 34, { size: 28 })));
  });
  list.push(['box', 0, 280, 854, 200, 0x1fa3c4]);
  names.forEach((key, i) => list.push(img(key, 12 + (i % 9) * 94, 286 + Math.floor(i / 9) * 64), ['text', 32 + (i % 9) * 94, 336 + Math.floor(i / 9) * 64, key.slice(5), 9]));
  await show(page, list);
  await shot(page, testInfo, 'icones');
  await expectClean(page);
});

test('em Canvas as texturas saem com o mesmo tamanho lógico', async ({ page }, testInfo) => {
  await open(page, { query: 'canvas=1' });
  const textures = await myTextures(page);
  const wrong = await page.evaluate((all) => Object.entries(all).filter(([key, [w, h, n]]) => {
    const f = window.__game.game.textures.getFrame(key, n === 1 ? '__BASE' : n - 1);
    return f.width !== w || f.height !== h;
  }).map(([key]) => key), textures);
  expect(wrong).toEqual([]);
  await show(page, beach(0));
  await shot(page, testInfo, 'canvas-praia');
  await expectClean(page);
});
