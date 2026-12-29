// Casca do jogo (G4): menu, história, mapa, ajustes, ajuda, pausa e vitória.
import { expect, test } from '@playwright/test';
import { SLIDES } from '../../src/data/slides.js';
import { expectClean, frames, goto, open, state, tap, waitTop } from './helpers.js';

// WebGL a 1708x960 por software fica lento quando outras suítes rodam junto.
test.describe.configure({ timeout: 180_000 });

const shot = async (page, testInfo, name) => {
  // Espera o fim de fade, flash e caminhada antes da captura.
  await page.waitForFunction(() => {
    const scene = window.__game.game.scene.getScene(window.__game.state().top);
    const { fadeEffect, flashEffect } = scene.cameras.main;
    return !fadeEffect.isRunning && !flashEffect.isRunning && !scene.walking;
  });
  await frames(page, 3);
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
};
const press = async (page, key) => {
  await page.keyboard.press(key, { delay: 60 });
  await frames(page, 5);
};

test('roteiro: quantidade e tamanho dos slides', () => {
  expect(Object.fromEntries(Object.entries(SLIDES).map(([id, s]) => [id, s.length]))).toEqual({ intro: 5, afterBeach: 2, afterAbyss: 2, afterRiver: 2, ending: 4 });
  for (const slide of Object.values(SLIDES).flat()) expect(slide.text.length, slide.text).toBeLessThanOrEqual(160);
});

test('primeira partida: JOGAR mostra a introdução e depois o mapa', async ({ page }, testInfo) => {
  await open(page, { fast: false, rs: 2 });
  expect((await state(page)).view.playLabel).toBe('JOGAR');
  await shot(page, testInfo, 'menu');
  await tap(page, 'menu.play');
  await waitTop(page, 'Story');
  for (let i = 0; i < 5; i++) {
    expect((await state(page)).view).toEqual({ id: 'intro', index: i, total: 5 });
    await shot(page, testInfo, `intro-${i}`);
    await tap(page, 'story.next');
  }
  await waitTop(page, 'WorldMap');
  expect((await state(page)).save.introSeen).toBe(true);
  await shot(page, testInfo, 'mapa-inicio');
  await expectClean(page);
});

test('história: Pular, teclado e nenhuma borda no movimento', async ({ page }, testInfo) => {
  await open(page);
  await goto(page, 'Story', { id: 'intro' });
  await tap(page, 'story.skip');
  await waitTop(page, 'WorldMap');
  for (const id of ['afterBeach', 'afterAbyss', 'afterRiver', 'ending']) {
    await goto(page, 'Story', { id });
    for (let i = 0; i < SLIDES[id].length; i++) {
      // O fundo cobre a tela inteira no início, no meio e no fim do tween.
      const covered = await page.evaluate(() => new Promise((done) => {
        const { art, tweens } = window.__game.game.scene.getScene('Story');
        const inside = () => {
          const b = art.list[0].getBounds();
          return b.x <= 0 && b.y <= 0 && b.right >= 854 && b.bottom >= 480;
        };
        let ok = inside();
        const tween = tweens.getTweensOf(art)[0];
        let left = 30;
        const tick = () => {
          ok = ok && inside();
          if (--left > 0 && tween?.isPlaying()) requestAnimationFrame(tick);
          else done(ok);
        };
        requestAnimationFrame(tick);
      }));
      expect(covered, `${id} ${i}`).toBe(true);
      await shot(page, testInfo, `${id}-${i}`);
      await press(page, 'Enter');
    }
    await waitTop(page, id === 'ending' ? 'Victory' : 'WorldMap');
  }
  await expectClean(page);
});

test('mapa: fase bloqueada avisa, fase aberta entra e CONTINUAR aparece', async ({ page }, testInfo) => {
  await open(page, { fast: false, save: { introSeen: true, done: ['beach'], stars: { beach: 2 }, lastLevel: 'beach' } });
  expect((await state(page)).view.playLabel).toBe('CONTINUAR');
  await shot(page, testInfo, 'menu-continuar');
  await tap(page, 'menu.play');
  await waitTop(page, 'WorldMap');
  expect((await state(page)).view).toEqual({ selected: 'abyss', unlocked: ['beach', 'abyss'], stars: 2 });
  await tap(page, 'map.stairs');
  await page.waitForFunction(() => window.__game.game.scene.getScene('WorldMap').activeToast?.alpha === 1);
  expect(await page.evaluate(() => window.__game.game.scene.getScene('WorldMap').activeToast.list[1].text)).toContain('Rio da Iara');
  await shot(page, testInfo, 'mapa-bloqueado');
  expect((await state(page)).top).toBe('WorldMap');
  expect((await state(page)).view.selected).toBe('abyss');
  await tap(page, 'map.beach');
  expect((await state(page)).view.selected).toBe('beach');
  await tap(page, 'map.back');
  await waitTop(page, 'Menu');
  await tap(page, 'menu.play');
  await waitTop(page, 'WorldMap');
  await tap(page, 'map.enter');
  await waitTop(page, 'Abyss');
  await goto(page, 'WorldMap');
  await page.evaluate(() => window.__game.setSave({ done: ['beach', 'abyss', 'river', 'stairs'], stars: { beach: 3, abyss: 2, river: 1, stairs: 3 }, lastLevel: 'stairs' }));
  await goto(page, 'WorldMap');
  await shot(page, testInfo, 'mapa-completo');
  await expectClean(page);
});

test('mapa: Cirilo anda pela curva da trilha, mesmo mudando o destino no caminho', async ({ page }) => {
  await open(page, { fast: false, save: { introSeen: true, done: ['beach', 'abyss', 'river'], lastLevel: 'beach' } });
  await goto(page, 'WorldMap');
  // Distância, quadro a quadro, até a trilha pontilhada (o Cirilo pisa 14 px acima dela).
  const worst = () => page.evaluate(() => new Promise((done) => {
    const scene = window.__game.game.scene.getScene('WorldMap');
    const nodes = [[150, 330], [330, 200], [520, 300], [690, 170]];
    const controls = [[[230, 320], [240, 210]], [[430, 190], [420, 300]], [[630, 300], [590, 180]]];
    const trail = controls.flatMap(([c1, c2], i) => Array.from({ length: 201 }, (_, k) => {
      const t = k / 200;
      const u = 1 - t;
      return [0, 1].map((a) => u ** 3 * nodes[i][a] + 3 * u * u * t * c1[a] + 3 * u * t * t * c2[a] + t ** 3 * nodes[i + 1][a]);
    }));
    let max = 0;
    let steps = 0;
    const tick = () => {
      const { x, y } = scene.cirilo;
      max = Math.max(max, Math.min(...trail.map(([a, b]) => Math.hypot(a - x, b - (y + 14)))));
      if (++steps === 20) scene.select('beach'); // volta no meio do caminho
      if (scene.walking || steps < 20) requestAnimationFrame(tick);
      else done({ max, at: [Math.round(x), Math.round(y)] });
    };
    requestAnimationFrame(tick);
  }));
  const walk = await worst();
  expect(walk.max).toBeLessThan(3);
  expect(walk.at).toEqual([150, 316]);
  await expectClean(page);
});

test('ajustes: música e sons persistem após recarregar', async ({ page }, testInfo) => {
  await open(page);
  await tap(page, 'menu.settings');
  await waitTop(page, 'Settings');
  await shot(page, testInfo, 'ajustes-ligados');
  await tap(page, 'settings.music');
  await tap(page, 'settings.sfx');
  await shot(page, testInfo, 'ajustes');
  await page.reload();
  await page.waitForFunction(() => window.__game?.state().ready);
  const s = await state(page);
  expect(s.save.settings).toEqual({ music: false, sfx: false });
  expect(s.audio.musicEnabled).toBe(false);
  expect(s.audio.sfxEnabled).toBe(false);
  await tap(page, 'menu.settings');
  await waitTop(page, 'Settings');
  await tap(page, 'settings.music');
  expect((await state(page)).save.settings.music).toBe(true);
  await press(page, 'Escape');
  await waitTop(page, 'Menu');
  await expectClean(page);
});

test('ajustes: apagar o progresso pede confirmação', async ({ page }, testInfo) => {
  await open(page, { save: { introSeen: true, done: ['beach'], stars: { beach: 3 }, settings: { sfx: false } } });
  await tap(page, 'menu.settings');
  await waitTop(page, 'Settings');
  await tap(page, 'settings.reset');
  await shot(page, testInfo, 'ajustes-confirmar');
  await tap(page, 'settings.back'); // desiste
  expect((await state(page)).save.done).toEqual(['beach']);
  await tap(page, 'settings.reset');
  await tap(page, 'settings.confirm');
  await waitTop(page, 'Menu');
  const s = await state(page);
  expect(s.save.done).toEqual([]);
  expect(s.save.introSeen).toBe(false);
  expect(s.save.settings.sfx).toBe(false);
  expect(s.view.playLabel).toBe('JOGAR');
  await expectClean(page);
});

test('teclado: a tecla que fecha uma tela não age na tela de baixo', async ({ page }, testInfo) => {
  await open(page);
  await press(page, 'ArrowDown');
  await press(page, 'Enter');
  await waitTop(page, 'Help');
  await shot(page, testInfo, 'ajuda');
  await press(page, 'Enter'); // Voltar
  await waitTop(page, 'Menu');
  await frames(page, 10);
  expect((await state(page)).top).toBe('Menu');

  await goto(page, 'Beach', { skipIntro: true });
  await press(page, 'Escape');
  await waitTop(page, 'Pause');
  await tap(page, 'pause.settings');
  await waitTop(page, 'Settings');
  await press(page, 'Escape');
  await waitTop(page, 'Pause');
  await frames(page, 10);
  expect((await state(page)).top).toBe('Pause');
  await press(page, 'Escape');
  await waitTop(page, 'Beach');
  await expectClean(page);
});

test('pausa: continuar, recomeçar, mapa e sobre os lenhadores', async ({ page }, testInfo) => {
  await open(page);
  await goto(page, 'Beach', { skipIntro: true });
  const openPause = () => page.evaluate(() => window.__game.game.scene.getScene('Beach').openOverlay('Pause', { levelKey: 'Beach', levelId: 'beach' }));
  await openPause();
  await waitTop(page, 'Pause');
  await shot(page, testInfo, 'pausa');
  await tap(page, 'pause.resume');
  await waitTop(page, 'Beach');

  await page.evaluate(() => window.__game.game.scene.getScene('Beach').openOverlay('Woodcutters', { seed: 7 }));
  await waitTop(page, 'Woodcutters');
  await page.evaluate(() => window.__game.game.scene.getScene('Woodcutters').openOverlay('Pause', { levelKey: 'Beach', levelId: 'beach' }));
  await waitTop(page, 'Pause');
  await tap(page, 'pause.retry');
  await waitTop(page, 'Beach');
  await frames(page, 10);
  const s = await state(page);
  expect(s.scenes).toEqual(['Beach']);
  expect(s.paused).toEqual([]);

  await openPause();
  await waitTop(page, 'Pause');
  await tap(page, 'pause.map');
  await waitTop(page, 'WorldMap');
  expect((await state(page)).scenes).toEqual(['WorldMap']);
  await expectClean(page);
});

test('vitória mostra o total de estrelas e leva ao mapa ou ao menu', async ({ page }, testInfo) => {
  await open(page, { fast: false, rs: 2, save: { introSeen: true, done: ['beach', 'abyss', 'river', 'stairs'], stars: { beach: 3, abyss: 2, river: 3, stairs: 3 } } });
  await goto(page, 'Victory');
  expect((await state(page)).view).toEqual({ stars: 11 });
  await frames(page, 30);
  await shot(page, testInfo, 'vitoria');
  await tap(page, 'victory.map');
  await waitTop(page, 'WorldMap');
  await goto(page, 'Victory');
  await tap(page, 'victory.menu');
  await waitTop(page, 'Menu');
  await expectClean(page);
});
