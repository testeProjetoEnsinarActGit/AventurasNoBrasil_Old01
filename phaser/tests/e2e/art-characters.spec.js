// Galeria e verificação da arte de personagens e criaturas (design.md §7, §10, §11).
import { expect, test } from '@playwright/test';
import { ANIMS, TEXTURES } from '../../src/art/manifest.js';
import { expectClean, frames, open, state } from './helpers.js';

test.use({ viewport: { width: 1708, height: 960 } });

const PORTRAITS = ['cirilo', 'curupira', 'saci', 'iara', 'boitata', 'taina'].map((n) => `portrait-${n}`);
const KEYS = ['cirilo', 'taina', 'woodcutter', ...PORTRAITS, 'curupira', 'saci', 'iara', 'boto', 'mula', 'boitata', 'crab', 'bird', 'whirlwind'];

const GROUNDED = { cirilo: [0, 1], taina: [0, 1, 2, 3], woodcutter: [0, 1, 2, 3], curupira: [0, 1, 2, 3], saci: [0, 1], mula: [0, 1, 2, 3], crab: [0, 1, 2, 3] };

/** Lê os pixels de cada quadro na textura de origem. */
const measure = (page, keys) => page.evaluate((list) => Object.fromEntries(list.map(([key, count]) => {
  const textures = window.__game.game.textures;
  const data = [];
  const out = { frames: [], diffs: {} };
  for (let i = 0; i < count; i++) {
    const f = textures.getFrame(key, i);
    const canvas = document.createElement('canvas');
    canvas.width = f.cutWidth;
    canvas.height = f.cutHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(textures.get(key).getSourceImage(), f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight);
    const px = ctx.getImageData(0, 0, f.cutWidth, f.cutHeight).data;
    data.push(px);
    const S = textures.get(key).source[0].resolution;
    let filled = 0;
    let low = 0;
    const edge = { left: 0, top: 0, right: 0, bottom: 0 };
    for (let y = 0; y < f.cutHeight; y++) {
      for (let x = 0; x < f.cutWidth; x++) {
        if (px[(y * f.cutWidth + x) * 4 + 3] < 40) continue;
        filled++;
        low = y;
        if (x < S) edge.left++;
        if (y < S) edge.top++;
        if (x >= f.cutWidth - S) edge.right++;
        if (y >= f.cutHeight - S) edge.bottom++;
      }
    }
    out.frames.push({ gap: f.height - (low + 1) / S, w: f.width, h: f.height, filled: filled / (f.cutWidth * f.cutHeight), edge });
  }
  for (let a = 0; a < count; a++) {
    for (let b = a + 1; b < count; b++) {
      let changed = 0;
      for (let p = 0; p < data[a].length; p += 4) {
        if (Math.abs(data[a][p] - data[b][p]) + Math.abs(data[a][p + 1] - data[b][p + 1]) + Math.abs(data[a][p + 3] - data[b][p + 3]) > 60) changed++;
      }
      out.diffs[`${a}-${b}`] = changed / (data[a].length / 4);
    }
  }
  return [key, out];
})), keys.map((k) => [k, TEXTURES[k][2]]));

function check(result) {
  const leaks = [];
  for (const key of KEYS) {
    const [w, h] = TEXTURES[key];
    result[key].frames.forEach((f, i) => {
      expect([f.w, f.h], `${key}#${i} tamanho`).toEqual([w, h]);
      expect(f.filled, `${key}#${i} vazio`).toBeGreaterThan(0.08);
      for (const [side, n] of Object.entries(f.edge)) if (n) leaks.push(`${key}#${i} ${side} ${n}`);
    });
  }
  expect(leaks, 'quadros que encostam na borda').toEqual([]);
  // Quadros com os pés no chão: base opaca a 2 px do fim do quadro (tolerância de 1 px).
  for (const [key, list] of Object.entries(GROUNDED)) {
    for (const i of list) {
      const { gap } = result[key].frames[i];
      expect(gap, `${key}#${i} pés`).toBeGreaterThanOrEqual(1);
      expect(gap, `${key}#${i} pés`).toBeLessThanOrEqual(3);
    }
  }
  // Quadros seguidos de cada animação são diferentes.
  for (const anim of ANIMS.filter((a) => KEYS.includes(a.tex) && a.frames.length > 1)) {
    anim.frames.forEach((a, i) => {
      const b = anim.frames[(i + 1) % anim.frames.length];
      const diff = result[anim.tex].diffs[a < b ? `${a}-${b}` : `${b}-${a}`];
      expect(diff, `${anim.key} ${a}->${b}`).toBeGreaterThan(0.012);
    });
  }
  // Corrida: todos os pares são claramente distintos.
  for (let a = 2; a <= 7; a++) {
    for (let b = a + 1; b <= 7; b++) expect(result.cirilo.diffs[`${a}-${b}`], `corrida ${a}/${b}`).toBeGreaterThan(0.04);
  }
}

async function expectOwnArt(page) {
  const now = await state(page);
  expect(now.missingTextures.filter((k) => KEYS.includes(k))).toEqual([]);
  expect(now.loadFailures.filter((f) => /art\/(characters|creatures)\.js/.test(f.module))).toEqual([]);
  await expectClean(page);
}

/** rows: [{ keys, scale }] desenhadas sobre a metade clara e a escura. */
const gallery = (page, rows, background) => page.evaluate(([layout, bg, table]) => {
  const { game } = window.__game;
  for (const s of game.scene.scenes) if (s.sys.isActive() || s.sys.isPaused()) game.scene.stop(s.sys.settings.key);
  if (game.scene.keys.Gallery) game.scene.remove('Gallery');
  game.scene.add('Gallery', {
    create() {
      this.cameras.main.setOrigin(0, 0).setZoom(2).setBackgroundColor(bg);
      let y = 4;
      for (const row of layout) {
        const { keys } = row;
        let x = 4;
        let tall = 0;
        for (const key of keys) {
          const [w, h, count] = table[key];
          const scale = row.scale ?? 64 / Math.max(w, h); // sem escala: miniatura de 64 px
          for (let i = 0; i < count; i++) {
            if (x + w * scale > 852) {
              x = 4;
              y += Math.max(tall, h * scale) + 2;
              tall = 0;
            }
            this.add.image(x, y, key, i).setOrigin(0).setScale(scale);
            x += w * scale + 2;
            tall = Math.max(tall, h * scale);
          }
        }
        y += tall + 4;
      }
    }
  }, true);
}, [rows, background, TEXTURES]);

const PAGES = {
  'jogo': [{ keys: ['cirilo', 'taina', 'woodcutter', 'curupira', 'saci', 'iara', 'boto', 'mula', 'crab', 'bird', 'whirlwind', 'boitata'], scale: 1 }],
  'cirilo': [{ keys: ['cirilo'], scale: 2.1 }],
  'taina-lenhador': [{ keys: ['taina'], scale: 2.1 }, { keys: ['woodcutter'], scale: 2.6 }],
  'retratos': [{ keys: PORTRAITS, scale: 1.4 }],
  'curupira-saci': [{ keys: ['curupira'], scale: 1.9 }, { keys: ['saci'], scale: 2.1 }],
  'iara-boto': [{ keys: ['iara'], scale: 2.1 }, { keys: ['boto'], scale: 2.8 }],
  'mula-bichos': [{ keys: ['mula'], scale: 2 }, { keys: ['crab', 'bird'], scale: 3 }, { keys: ['whirlwind'], scale: 1.4 }],
  'boitata': [{ keys: ['boitata'], scale: 1.6 }],
  'miniaturas-64px': [{ keys: ['curupira', 'saci', 'iara', 'boto', 'mula', 'boitata', 'crab', 'bird', 'whirlwind'] }]
};

test('arte própria: chaves, tamanhos e quadros', async ({ page }, info) => {
  await open(page, { rs: 2 }); // a galeria usa zoom 2 e mede a textura em resolução dupla
  await expectOwnArt(page);
  for (const [name, rows] of Object.entries(PAGES)) {
    for (const [tone, background] of [['claro', '#d9f6ff'], ['escuro', '#1b1b4b']]) {
      await gallery(page, rows, background);
      await frames(page, 4);
      await page.screenshot({ path: `${info.project.outputDir}/galeria/${name}-${tone}.png` });
    }
  }
  check(await measure(page, KEYS));
  await expectClean(page);
});

test('arte própria em Canvas (?canvas=1): resolução 1 e mesmo tamanho lógico', async ({ page }) => {
  await open(page, { query: 'canvas=1' });
  await expectOwnArt(page);
  check(await measure(page, KEYS));
});
