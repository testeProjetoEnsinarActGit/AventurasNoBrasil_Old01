// Abismo do Saci: pulos reais por teclado nas duas placas, erros, queda, troca e final.
import { expect, test } from '@playwright/test';
import { expectClean, frames, goto, open, skipDialogs, state, waitTop } from './helpers.js';

const view = async (page) => (await state(page)).view;
const shot = (page, testInfo, name) => page.screenshot({ path: testInfo.outputPath(`${name}.png`) });

async function start(page, data = { skipIntro: true }, options) {
  await open(page, options);
  await goto(page, 'Abyss', data);
}

/** Cirilo na ilha da travessia n, parado e livre para pular. */
async function ready(page, n) {
  await page.waitForFunction((step) => {
    const v = window.__game.state().view;
    return v.step === step && !v.locked && v.player.grounded;
  }, n);
  return view(page);
}

/*
 * Teclado de verdade, relógio controlado só durante o pulo: o laço do jogo dorme e cada quadro (1/60 s) é pedido
 * pelo teste, então o instante de cada tecla não depende da velocidade da máquina. Os tweens do Phaser usam o
 * relógio real; por isso o laço acorda logo depois do pouso.
 */
const freeze = (page) => page.evaluate(() => {
  const { loop } = window.__game.game;
  window.clock = loop.time;
  loop.sleep();
});
const wake = (page) => page.evaluate(() => window.__game.game.loop.wake());

/** Avança quadros, sem desenhar, até a condição sobre a view `v`. */
async function advance(page, condition) {
  const reached = await page.evaluate((source) => {
    const test = new Function('v', `return ${source};`);
    const { game } = window.__game;
    const scene = game.scene.getScene('Abyss');
    const draw = game.scene.render;
    game.scene.render = () => {};
    let found = false;
    for (let i = 0; i < 600 && !(found = test(scene.getTestState())); i++) {
      game.step((window.clock += 1000 / 60), 1000 / 60);
    }
    game.scene.render = draw;
    return found;
  }, condition);
  expect(reached, `quadros esgotados esperando: ${condition}`).toBe(true);
}

/** Pula só com o teclado: corre até `takeoff` (ou pula parado), segura o pulo e solta a seta sobre o destino. */
async function jump(page, to, takeoff) {
  await freeze(page);
  await page.keyboard.down('ArrowRight');
  if (takeoff) await advance(page, `v.player.x >= ${takeoff}`);
  await page.keyboard.down('Space');
  await advance(page, `v.player.x >= ${to - 12}`);
  await page.keyboard.up('ArrowRight');
  await advance(page, 'v.player.grounded || v.locked');
  await page.keyboard.up('Space');
  await wake(page);
}

/** near: pulo do meio da ilha. far: corre até perto da beirada antes de pular. */
const jumpOn = (page, v, option) => jump(page, option.x + option.w / 2, option.slot === 'far' ? v.island.x + 130 : null);

/** Solta Cirilo um pouco acima do topo, para haver um pouso de verdade. */
const drop = (page, x, y = 296) => page.evaluate(([a, b]) => window.__game.teleport(a, b), [x, y]);
const right = (v) => v.options.find((o) => o.right);
const wrong = (v) => v.options.find((o) => !o.right);
const middle = (option) => option.x + option.w / 2;

async function cross(page, n) {
  const v = await ready(page, n);
  await drop(page, middle(right(v)));
  await page.waitForFunction(() => window.__game.state().view.resolved);
  await drop(page, v.island.x + 430 + 80);
  await page.waitForFunction((step) => window.__game.state().view.step === step, n + 1);
}

// Semente 7 e 1: a placa errada da 1ª travessia muda de lado, então as duas são provadas nos dois papéis.
for (const seed of [7, 1]) {
  test(`teclado: erra, volta, acerta e chega à próxima ilha (semente ${seed})`, async ({ page }, testInfo) => {
    await start(page, { skipIntro: true, seed }, { seed, fast: false });
    let v = await ready(page, 0);
    await shot(page, testInfo, 'inicio');

    const trap = wrong(v);
    await jumpOn(page, v, trap);
    await page.waitForFunction(() => window.__game.game.scene.getScene('Abyss').mode === 'returning');
    await frames(page, 4);
    await shot(page, testInfo, 'redemoinho');
    v = await ready(page, 0);
    expect(v.bulbs).toBe(2);
    expect(v.errors).toBe(1);
    expect(v.resolved).toBe(false);
    expect(Math.abs(v.player.x - (v.island.x + 80))).toBeLessThan(8);
    await shot(page, testInfo, 'depois-do-erro');

    const goal = right(v);
    expect(goal.slot).not.toBe(trap.slot);
    await jumpOn(page, v, goal);
    await page.waitForFunction(() => window.__game.state().view.resolved && window.__game.state().view.player.grounded);
    await frames(page, 30);
    v = await view(page);
    expect(v.errors).toBe(1);
    expect(v.player.y).toBeLessThan(330);
    await shot(page, testInfo, 'acerto');

    await jump(page, v.island.x + 430 + 60);
    v = await ready(page, 1);
    expect(v.bulbs).toBe(2);
    await shot(page, testInfo, 'travessia-2');
    await expectClean(page);
  });
}

test('teclado: toque curto na beirada cai na placa de perto', async ({ page }) => {
  await start(page);
  const v = await ready(page, 0);
  await freeze(page);
  await page.keyboard.down('ArrowRight');
  await advance(page, `v.player.x >= ${v.island.x + 150}`);
  await page.keyboard.down('Space');
  await advance(page, '!v.player.grounded');
  await page.keyboard.up('Space');
  await advance(page, `v.player.x >= ${v.options[0].x + 20}`);
  await page.keyboard.up('ArrowRight');
  await advance(page, 'v.player.grounded');
  await wake(page);
  await page.waitForFunction(() => window.__game.state().view.resolved || window.__game.state().view.errors > 0);
  const after = await view(page);
  expect(after.resolved).toBe(v.options[0].right);
  expect(after.errors).toBe(v.options[0].right ? 0 : 1);
  await expectClean(page);
});

test('pulo apertado no pouso não escapa da pedra errada; três erros abrem o incentivo', async ({ page }, testInfo) => {
  await start(page);
  for (let i = 1; i <= 3; i++) {
    const v = await ready(page, 0);
    // Aperta o pulo com Cirilo quase tocando a pedra: o buffer não pode valer.
    await page.evaluate((x) => new Promise((done) => {
      const scene = window.__game.game.scene.getScene('Abyss');
      const { player } = scene;
      window.escaped = false;
      const watch = () => {
        if (scene.mode === 'wrong' && player.body.velocity.y < -100) window.escaped = true;
        if (scene.mode === 'returning') scene.physics.world.off('worldstep', watch);
      };
      scene.physics.world.on('worldstep', watch);
      player.body.reset(x, 312);
      window.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 32, bubbles: true }));
      done();
    }), middle(wrong(v)));
    await page.waitForFunction((n) => window.__game.state().view.errors === n, i);
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { keyCode: 32, bubbles: true })));
    expect(await page.evaluate(() => window.escaped)).toBe(false);
  }
  await page.waitForFunction(() => window.__game.state().targets['dialog.next']);
  expect((await view(page)).locked).toBe(true);
  await shot(page, testInfo, 'sem-lampadas');
  await skipDialogs(page);
  const v = await ready(page, 0);
  expect(v.bulbs).toBe(3);
  expect(Math.abs(v.player.x - (v.island.x + 80))).toBeLessThan(8);
  await expectClean(page);
});

test('queda no vazio não gasta lâmpada; depois do acerto a volta é na pedra certa', async ({ page }) => {
  await start(page);
  let v = await ready(page, 0);
  await drop(page, v.island.x + 185, 420);
  await page.waitForFunction(() => window.__game.state().view.locked);
  v = await ready(page, 0);
  expect(v.errors).toBe(0);
  expect(v.bulbs).toBe(3);

  await drop(page, middle(right(v)));
  await page.waitForFunction(() => window.__game.state().view.resolved);
  await drop(page, middle(wrong(v))); // a outra pedra não pune mais
  await page.waitForFunction(() => window.__game.state().view.player.grounded);
  await frames(page, 30);
  expect((await view(page)).errors).toBe(0);
  await drop(page, v.island.x + 415, 480);
  await page.waitForFunction(() => window.__game.state().view.locked);
  await page.waitForFunction(() => !window.__game.state().view.locked && window.__game.state().view.player.grounded);
  v = await view(page);
  expect(v.resolved).toBe(true);
  expect(Math.abs(v.player.x - middle(right(v)))).toBeLessThan(8);
  await expectClean(page);
});

test('dez travessias: troca do Saci, lâmpada de volta e final com a Tainá', async ({ page }, testInfo) => {
  await start(page, { skipIntro: true }, { fast: false }); // capturas com o ritmo real
  const v0 = await ready(page, 0);
  await drop(page, middle(wrong(v0)));
  await page.waitForFunction(() => window.__game.state().view.errors === 1);

  for (let n = 0; n < 2; n++) await cross(page, n);
  // Os números de antes da troca aparecem enquanto o Saci avisa.
  await page.waitForFunction(() => window.__game.state().view.swapping);
  const before = await view(page);
  expect(before.step).toBe(2);
  expect(before.locked).toBe(true);
  await shot(page, testInfo, 'troca');
  const after = await ready(page, 2);
  expect(after.options.map((o) => o.value)).toEqual(before.options.map((o) => o.value).reverse());
  expect(after.options.map((o) => o.right)).toEqual(before.options.map((o) => o.right).reverse());
  // Cada número volta ao centro da própria placa.
  await frames(page, 10);
  const plaques = await page.evaluate(() => {
    const scene = window.__game.game.scene.getScene('Abyss');
    return scene.options[2].map(({ label }) => ({ text: label.text, x: label.x, y: label.y }));
  });
  expect(plaques).toEqual(after.options.map((o) => ({ text: String(o.value), x: 0, y: 17 })));
  await shot(page, testInfo, 'depois-da-troca');

  await cross(page, 2); // terceiro acerto seguido
  expect((await view(page)).bulbs).toBe(3);
  for (let n = 3; n < 9; n++) await cross(page, n);
  await ready(page, 9);
  await shot(page, testInfo, 'conta-dificil');
  // A conta mais larga possível (três termos) cabe no rodapé.
  const fits = await page.evaluate(() => {
    const { equation } = window.__game.game.scene.getScene('Abyss');
    const before = equation.text;
    equation.setText('20 + 12 \u2212 18 = ?');
    const { width } = equation;
    window.restoreEquation = () => equation.setText(before);
    return width;
  });
  expect(fits).toBeLessThan(320);
  await shot(page, testInfo, 'conta-larga');
  await page.evaluate(() => window.restoreEquation());
  await cross(page, 9);
  await frames(page, 4);
  await shot(page, testInfo, 'final');
  expect((await view(page)).equation).toBeNull();
  await waitTop(page, 'Story');
  expect((await state(page)).save.done).toContain('abyss');
  await expectClean(page);
});

test('introdução do Saci trava Cirilo até o fim da conversa', async ({ page }, testInfo) => {
  await start(page, {}, { fast: false, rs: 2 });
  await page.waitForFunction(() => window.__game.state().targets['dialog.next']);
  expect((await view(page)).locked).toBe(true);
  await frames(page, 90);
  await shot(page, testInfo, 'introducao');
  await skipDialogs(page);
  await ready(page, 0);
  await expectClean(page);
});
