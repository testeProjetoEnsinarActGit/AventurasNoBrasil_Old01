// Fumaça da fundação. Não depende do conteúdo dos stubs: fases com skipIntro e só deslocamentos.
import { expect, test } from '@playwright/test';
import { expectClean, frames, goto, hold, open, skipDialogs, state, tap, targetPoint, waitTop } from './helpers.js';

const LEVELS = ['Beach', 'Abyss', 'River', 'Stairs'];
const ALL = [
  ['Menu', {}], ['Story', { id: 'intro' }], ['WorldMap', {}], ['Beach', { skipIntro: true }], ['Woodcutters', { from: 'Beach', seed: 7 }],
  ['Abyss', { skipIntro: true }], ['River', { skipIntro: true }], ['Stairs', { skipIntro: true }], ['Victory', {}],
  ['Help', { from: 'Menu' }], ['Pause', { from: 'Beach', levelKey: 'Beach', levelId: 'beach' }], ['Settings', { from: 'Menu' }]
];
const shot = (page, testInfo, name) => page.screenshot({ path: testInfo.outputPath(`${name}.png`) });

/** Todas as texturas do manifesto com tamanho lógico e quadros do contrato. */
const badTextures = (page) => page.evaluate(async () => {
  const { TEXTURES } = await import('/src/art/manifest.js');
  const { textures } = window.__game.game;
  return Object.entries(TEXTURES).filter(([key, [w, h, n]]) => {
    if (!textures.exists(key)) return true;
    return Array.from({ length: n }, (_, i) => textures.getFrame(key, n === 1 ? '__BASE' : i))
      .some((f, i) => f.width !== w || f.height !== h || (n > 1 && f.name !== i));
  }).map(([key]) => key);
});

test('boot: menu abre em WebGL, sem falhas e sem sair da origem', async ({ page, baseURL }) => {
  const external = [];
  const missing404 = [];
  page.on('request', (r) => { if (!r.url().startsWith(baseURL) && !r.url().startsWith('data:')) external.push(r.url()); });
  page.on('response', (r) => { if (r.status() >= 400) missing404.push(r.url()); });
  await open(page);
  const s = await state(page);
  expect(s.top).toBe('Menu');
  expect(s.loadFailures).toEqual([]);
  expect(Array.isArray(s.missingTextures)).toBe(true);
  expect(await page.evaluate(() => window.__game.game.renderer.type === window.Phaser.WEBGL)).toBe(true);
  expect(await badTextures(page)).toEqual([]);
  expect(external).toEqual([]);
  expect(missing404).toEqual([]);
  await expectClean(page);
});

test('todas as cenas abrem por goto, inclusive duas vezes', async ({ page }) => {
  await open(page);
  for (const [key, data] of [...ALL, ...ALL]) await goto(page, key, data);
  await page.evaluate(() => window.__game.goto('Boot'));
  await waitTop(page, 'Menu');
  expect((await state(page)).loadFailures).toEqual([]);
  await expectClean(page);
});

test('?canvas=1 usa Canvas e mantém os tamanhos lógicos', async ({ page }) => {
  await open(page, { query: 'canvas=1' });
  expect(await page.evaluate(() => window.__game.game.renderer.type === window.Phaser.CANVAS)).toBe(true);
  expect(await badTextures(page)).toEqual([]);
  for (const key of LEVELS) await goto(page, key, { skipIntro: true });
  await expectClean(page);
});

test('pausa e retomada por botão e por teclado, e reinício pela pausa', async ({ page }) => {
  await open(page);
  await goto(page, 'Beach', { skipIntro: true });
  await hold(page, 'ArrowRight', 300);
  await tap(page, 'hud.pause');
  await waitTop(page, 'Pause');
  const frozen = await page.evaluate(() => window.__game.game.scene.getScene('Beach').player.x);
  await frames(page, 10);
  expect(await page.evaluate(() => window.__game.game.scene.getScene('Beach').player.x)).toBe(frozen);
  expect((await state(page)).paused).toContain('Beach');
  await tap(page, 'pause.resume');
  await waitTop(page, 'Beach');
  for (const key of ['Escape', 'p']) {
    await page.keyboard.press(key, { delay: 60 });
    await waitTop(page, 'Pause');
    await frames(page, 5);
    expect((await state(page)).top).toBe('Pause');
    await page.keyboard.press(key, { delay: 60 });
    await waitTop(page, 'Beach');
    await frames(page, 5);
    expect((await state(page)).top).toBe('Beach');
  }
  await tap(page, 'hud.pause');
  await tap(page, 'pause.retry');
  await waitTop(page, 'Beach');
  expect((await state(page)).paused).toEqual([]);
  await tap(page, 'hud.pause');
  await tap(page, 'pause.map');
  await waitTop(page, 'WorldMap');
  expect((await state(page)).scenes).toEqual(['WorldMap']);
  await expectClean(page);
});

test('menu: overlay abre, fecha e abre de novo', async ({ page }) => {
  await open(page);
  for (let i = 0; i < 2; i++) {
    await tap(page, 'menu.help');
    await waitTop(page, 'Help');
    await tap(page, 'help.back');
    await waitTop(page, 'Menu');
  }
  await expectClean(page);
});

test('jogador: 1 s de caminhada e pulo cheio', async ({ page }) => {
  await open(page);
  await goto(page, 'Beach', { skipIntro: true });
  await page.waitForFunction(() => window.__game.game.scene.getScene('Beach').player.body.blocked.down);
  // Medido dentro da página, em passos fixos de física.
  const measure = (keyCode, holdSteps, totalSteps) => page.evaluate(([code, hold, total]) => new Promise((done) => {
    const scene = window.__game.game.scene.getScene('Beach');
    const { body } = scene.player;
    const send = (type) => window.dispatchEvent(new KeyboardEvent(type, { keyCode: code, bubbles: true }));
    const x0 = body.x;
    const y0 = body.y;
    let top = y0;
    let steps = 0;
    const onStep = () => {
      steps += 1;
      top = Math.min(top, body.y);
      if (steps === hold) send('keyup');
      if (steps === total) {
        scene.physics.world.off('worldstep', onStep);
        done({ dx: body.x - x0, rise: y0 - top });
      }
    };
    scene.physics.world.on('worldstep', onStep);
    send('keydown');
  }), [keyCode, holdSteps, totalSteps]);

  const walk = await measure(39, 60, 60);
  expect(walk.dx).toBeGreaterThanOrEqual(180);
  expect(walk.dx).toBeLessThanOrEqual(230);
  await page.waitForFunction(() => window.__game.game.scene.getScene('Beach').player.body.velocity.x === 0);
  const jump = await measure(32, 27, 70);
  expect(jump.rise).toBeGreaterThanOrEqual(100);
  expect(jump.rise).toBeLessThanOrEqual(118);
  const view = (await state(page)).view.player;
  expect(view.grounded).toBe(true);
  await expectClean(page);
});

test('diálogo: letras aparecem, avança por teclado sem pular', async ({ page }, testInfo) => {
  await open(page, { fast: false });
  await goto(page, 'Beach', { skipIntro: true });
  await page.waitForFunction(() => window.__game.game.scene.getScene('Beach').player.body.blocked.down);
  await page.evaluate(async () => {
    const { showDialog } = await import('/src/ui/dialog.js');
    window.dialogDone = false;
    showDialog(window.__game.game.scene.getScene('Beach'), [
      { who: 'curupira', text: 'Olá, viajante! Eu cuido da mata. Alguns caranguejos se perderam na areia e precisam voltar ao mangue. Você me ajuda?' },
      { who: 'cirilo', text: 'Claro que sim!' }
    ], () => { window.dialogDone = true; });
  });
  await targetPoint(page, 'dialog.next');
  await page.keyboard.press('Enter', { delay: 60 }); // completa o texto
  await frames(page, 30);
  await shot(page, testInfo, 'dialogo');
  const y = await page.evaluate(() => window.__game.game.scene.getScene('Beach').player.y);
  for (let i = 0; i < 3; i++) await page.keyboard.press('Space', { delay: 60 });
  await page.waitForFunction(() => window.dialogDone);
  await frames(page, 6);
  expect(await page.evaluate(() => window.__game.game.scene.getScene('Beach').player.y)).toBe(y);
  await skipDialogs(page);
  await expectClean(page);
});

test('toque: andar e pular com dois dedos', async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 854, height: 480 } });
  const page = await context.newPage();
  await open(page);
  await goto(page, 'Beach', { skipIntro: true });
  await page.waitForFunction(() => window.__game.game.scene.getScene('Beach').player.body.blocked.down);
  const right = { ...(await targetPoint(page, 'touch.right')), id: 1 };
  const jump = { ...(await targetPoint(page, 'touch.jump')), id: 2 };
  const cdp = await context.newCDPSession(page);
  const start = (await state(page)).view.player;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right, jump] });
  await page.waitForFunction(([x, y]) => {
    const p = window.__game.state().view.player;
    return p.x > x + 30 && p.y < y - 60;
  }, [start.x, start.y]);
  await shot(page, testInfo, 'toque');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => window.__game.game.scene.getScene('Beach').player.body.velocity.x === 0);
  await expectClean(page);
  await context.close();
});

test('módulo quebrado entra em loadFailures e o jogo abre', async ({ page }) => {
  await page.route('**/src/scenes/help.js', (route) => route.fulfill({ contentType: 'text/javascript', body: 'export default class {' }));
  await page.route('**/src/art/props.js', (route) => route.fulfill({ contentType: 'text/javascript', body: 'export function (' }));
  await open(page);
  const failed = (await state(page)).loadFailures.map((f) => f.module).sort();
  expect(failed).toEqual(['art/props.js', 'scenes/help.js']);
  await tap(page, 'menu.help');
  await waitTop(page, 'Help');
  await tap(page, 'fallback.back');
  await waitTop(page, 'Menu');
});

test('capturas da interface: botões, HUD, aviso e conclusão', async ({ page }, testInfo) => {
  await open(page, { fast: false });
  // Cena própria do teste: não depende do conteúdo das cenas dos grupos.
  await page.evaluate(async () => {
    const { default: BaseScene } = await import('/src/core/base-scene.js');
    const ui = await import('/src/ui/widgets.js');
    const { createHud } = await import('/src/ui/hud.js');
    const { createFocus } = await import('/src/ui/focus.js');
    const { C } = await import('/src/constants.js');
    const { game } = window.__game;
    const scene = game.scene.add('Gallery', class extends BaseScene {
      constructor() {
        super('Gallery');
      }
    });
    window.__game.goto('Gallery');
    scene.setupCamera();
    scene.add.image(0, 0, 'sky-day').setOrigin(0);
    createHud(scene, { title: 'Resgate os caranguejos 3/6', bulbs: 2 });
    const items = [
      ui.button(scene, { x: 150, y: 130, label: 'JOGAR', icon: 'icon-play', name: 'g.normal' }),
      ui.button(scene, { x: 380, y: 130, label: 'Ajuda', icon: 'icon-help', color: C.sky, onTap: () => { window.galleryTaps = (window.galleryTaps ?? 0) + 1; } }),
      ui.button(scene, { x: 610, y: 130, label: 'Bloqueado', icon: 'icon-lock' }).setEnabled(false),
      ui.button(scene, { x: 150, y: 220, label: 'Apagar progresso', icon: 'icon-trash', color: C.bad }),
      ui.button(scene, { x: 380, y: 220, label: 'Ação', color: C.violet }),
      ui.button(scene, { x: 530, y: 220, w: 56, h: 56, icon: 'icon-gear', color: C.paper })
    ];
    createFocus(scene, items.map((obj) => ({ obj, activate: obj.activate })));
    ui.toast(scene, 'Muito bem! Faltam só três caranguejos.', { y: 320, ms: 100000 });
  });
  await waitTop(page, 'Gallery');
  const p = await targetPoint(page, 'g.normal');
  await page.keyboard.press('ArrowRight', { delay: 60 });
  await page.keyboard.press('Enter', { delay: 60 });
  await page.waitForFunction(() => window.galleryTaps === 1); // teclado move o foco e ativa
  await frames(page, 30);
  await shot(page, testInfo, 'botoes');
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await frames(page, 5);
  await shot(page, testInfo, 'botao-pressionado');
  await page.mouse.up();

  await goto(page, 'Beach', { skipIntro: true });
  await page.evaluate(() => window.__game.teleport(2000, 300));
  await page.waitForFunction(() => {
    const { cameras, player } = window.__game.game.scene.getScene('Beach');
    return player.body.blocked.down && Math.abs(player.x - cameras.main.scrollX - 854 * 0.4) < 2;
  });
  await page.evaluate(() => window.__game.game.scene.getScene('Beach').player.say('Eca! Isso dá sorte?', 100000));
  await frames(page, 30);
  await shot(page, testInfo, 'fase');
  await page.evaluate(() => window.__game.game.scene.getScene('Beach').complete());
  expect((await state(page)).save.done).toContain('beach');
  await page.waitForFunction(() => window.__game.game.scene.getScene('Beach').time.now > 0);
  await page.waitForFunction(() => {
    const scene = window.__game.game.scene.getScene('Beach');
    return scene.tweens.getTweens().filter((t) => t.isPlaying() && t.targets[0]?.texture?.key?.startsWith('icon-star')).length === 0;
  });
  await shot(page, testInfo, 'concluida');
  await waitTop(page, 'Story');
  await expectClean(page);
});
