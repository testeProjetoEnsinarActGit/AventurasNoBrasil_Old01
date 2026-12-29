// Praia e lenhadores (design.md §13).
import { expect, test } from '@playwright/test';
import { expectClean, frames, goto, open, skipDialogs, state, tap, waitTop } from './helpers.js';

// Software WebGL a 1708x960 é lento quando há vários navegadores: o limite de 90 s não basta.
test.describe.configure({ timeout: 300_000 });

const shot = (page, testInfo, name) => page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
const view = async (page) => (await state(page)).view;
const waitView = (page, fn, arg) => page.waitForFunction(fn, arg);
const crabs = (page, n) => waitView(page, (count) => window.__game.state().view.crabs >= count, n);

async function openBeach(page, options) {
  await open(page, options);
  await goto(page, 'Beach', { skipIntro: true });
  await page.waitForFunction(() => window.__game.state().view.player?.grounded);
  const failed = (await state(page)).loadFailures.map((f) => f.module);
  expect(failed.filter((m) => /beach|woodcutters/.test(m))).toEqual([]);
}

/** Leva Cirilo até os caranguejos que faltam, um a um, até somar `n`. */
async function teleportCollect(page, n) {
  while ((await view(page)).crabs < n) {
    const { nextCrab, crabs: have } = await view(page);
    await page.evaluate(([x, y]) => window.__game.teleport(x, y + 2), [nextCrab.x + 5, nextCrab.y]);
    await crabs(page, have + 1);
  }
}

async function goToCurupira(page) {
  await page.evaluate(() => window.__game.teleport(3500, 402));
  // A câmera ainda desliza depois do teleporte e o botão acompanha o Curupira: espere parar.
  await page.waitForFunction(() => {
    const scene = window.__game.game.scene.getScene('Beach');
    const goal = Math.max(0, Math.min(3800 - 854, scene.player.x - 854 * 0.4));
    return Math.abs(scene.cameras.main.scrollX - goal) < 1 && window.__game.state().targets['beach.talk']?.enabled;
  });
}

/**
 * Joga só com o teclado, dentro da página. O relógio do jogo avança 1/60 s por vez, sem desenhar:
 * o percurso é o mesmo em máquina lenta ou rápida.
 * ['walk', x] anda até x; ['jump', x] pula segurando a direção até x e espera pousar.
 */
const drive = (page, ops) => page.evaluate((list) => {
  const { game } = window.__game;
  const scene = game.scene.getScene('Beach');
  const down = new Set();
  const key = (code, pressed) => {
    if (down.has(code) === pressed) return;
    pressed ? down.add(code) : down.delete(code);
    window.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', { keyCode: code, bubbles: true }));
  };
  const LEFT = 37;
  const RIGHT = 39;
  const SPACE = 32;
  const DT = 1000 / 60;
  let time = game.loop.time;
  const advance = () => game.headlessStep((time += DT), DT);
  game.loop.sleep();
  try {
    for (const [type, x] of list) {
      const { player } = scene;
      const { body } = player;
      const dir = x >= player.x ? RIGHT : LEFT;
      let airborne = false;
      let over = false;
      for (let steps = 0; !over; steps++) {
        if (steps > 600) throw new Error(`parado (${type} ${x}) em x=${Math.round(player.x)} y=${Math.round(player.y)}`);
        const arrived = dir === RIGHT ? player.x >= x : player.x <= x;
        key(dir, !arrived);
        if (type === 'jump' && steps === 0) key(SPACE, true);
        advance();
        if (!body.blocked.down) airborne = true;
        if (airborne && body.velocity.y > 0) key(SPACE, false);
        over = type === 'walk' ? arrived && body.blocked.down : airborne && body.blocked.down;
      }
      [LEFT, RIGHT, SPACE].forEach((code) => key(code, false));
      advance();
    }
    return scene.getTestState().crabs;
  } finally {
    [LEFT, RIGHT, SPACE].forEach((code) => key(code, false));
    game.loop.wake();
  }
}, ops);

test('teclado: os 8 caranguejos são alcançáveis, do barco ao Curupira', async ({ page }) => {
  await openBeach(page);
  const legs = [
    [['walk', 562]],
    [['walk', 690], ['jump', 760], ['walk', 880], ['walk', 935], ['jump', 978]],
    [['walk', 1080], ['walk', 1190], ['jump', 1238], ['jump', 1290]],
    [['walk', 1605]],
    [['walk', 1650], ['jump', 1725], ['jump', 1860]],
    [['walk', 1980], ['jump', 2130], ['walk', 2320], ['jump', 2360]],
    [['walk', 2560], ['jump', 2618], ['jump', 2670]],
    [['walk', 2850], ['walk', 3205]]
  ];
  for (const [i, ops] of legs.entries()) {
    expect(await drive(page, ops), `trecho ${i + 1}`).toBe(i + 1);
  }
  await drive(page, [['walk', 3500]]);
  expect((await view(page)).nextCrab).toBeNull();
  await expectClean(page);
});

test('4 caranguejos bloqueiam; 6 abrem; os dois níveis por toque concluem a fase', async ({ page }) => {
  await openBeach(page);
  await page.keyboard.down('ArrowRight');
  await crabs(page, 1);
  await page.keyboard.up('ArrowRight');

  await teleportCollect(page, 4);
  await goToCurupira(page);
  await tap(page, 'beach.talk');
  await waitView(page, () => window.__game.state().view.dialog);
  await skipDialogs(page);
  await frames(page, 6);
  expect((await state(page)).top).toBe('Beach');
  expect((await view(page)).crabs).toBe(4);

  await teleportCollect(page, 6);
  await goToCurupira(page);
  await page.keyboard.press('e', { delay: 60 });
  await waitView(page, () => window.__game.state().view.dialog);
  await skipDialogs(page); // conversa do Curupira e explicação do nível 1
  await waitTop(page, 'Woodcutters');
  await skipDialogs(page);

  let v = await view(page);
  expect(v.level).toBe(1);
  expect(v.cards).toHaveLength(6);
  for (const i of v.solution) await tap(page, `wood.card${i}`);
  await waitView(page, () => window.__game.state().view.level === 2 && window.__game.state().targets['dialog.next']);
  await skipDialogs(page);

  v = await view(page);
  expect(v.cards).toHaveLength(8);
  for (const i of v.solution) await tap(page, `wood.card${i}`);
  await tap(page, 'wood.check');
  await waitView(page, () => window.__game.state().save.done.includes('beach'));
  expect((await state(page)).save.stars.beach).toBe(3);
  await waitTop(page, 'Story');
  await expectClean(page);
});

/** Só teclado: Tab leva o foco até o item e Enter ativa. */
async function keyActivate(page, index) {
  await page.waitForFunction(() => !window.__game.game.scene.getScene('Woodcutters').busy);
  for (let n = 0; n < 20; n++) {
    await page.keyboard.press('Tab', { delay: 40 });
    if (await page.evaluate(() => window.__game.game.scene.getScene('Woodcutters').focus.index) === index) break;
  }
  await page.keyboard.press('Enter', { delay: 40 });
}

async function keySkipDialogs(page) {
  await frames(page);
  for (let i = 0; i < 20 && (await state(page)).targets['dialog.next']; i++) {
    await page.keyboard.press('Enter', { delay: 40 });
    await frames(page, 3);
  }
}

test('teclado: erros geram rodada nova com dica e a fase ainda conclui', async ({ page }) => {
  await openBeach(page);
  await teleportCollect(page, 6);
  await goToCurupira(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await waitView(page, () => window.__game.state().view.dialog);
  await keySkipDialogs(page);
  await waitTop(page, 'Woodcutters');
  await keySkipDialogs(page);

  // Nível 1: três erros.
  let v = await view(page);
  const wrong = v.cards.map((c, i) => (c.right ? -1 : i)).filter((i) => i >= 0);
  for (const i of wrong) await keyActivate(page, i);
  await waitView(page, () => window.__game.state().targets['dialog.next']);
  await keySkipDialogs(page);
  v = await view(page);
  expect(v.level).toBe(1);
  expect(v.errors).toBe(3);
  expect(v.cards.filter((c) => c.selected && c.right)).toHaveLength(1);
  for (const i of v.solution.filter((i) => !v.cards[i].selected)) await keyActivate(page, i);
  await waitView(page, () => window.__game.state().view.level === 2 && window.__game.state().targets['dialog.next']);
  await keySkipDialogs(page);

  // Nível 2: conferir vazio não gasta; conta errada e contador fora de zero gastam e mantêm a seleção.
  await keyActivate(page, 8);
  expect((await view(page)).attempts).toBe(4);
  v = await view(page);
  const bad = v.cards.findIndex((c) => !c.right);
  await keyActivate(page, bad);
  await keyActivate(page, 8);
  await waitView(page, () => window.__game.state().view.attempts === 3 && window.__game.state().targets['wood.check']?.enabled);
  expect((await view(page)).cards[bad].selected).toBe(true);
  await keyActivate(page, bad); // desmarca
  expect((await view(page)).cards[bad].selected).toBe(false);
  await keyActivate(page, v.solution[0]); // um cartão só nunca zera
  for (let left = 2; left >= 0; left--) {
    await keyActivate(page, 8);
    await waitView(page, (n) => window.__game.state().view.attempts === n, left);
  }
  await waitView(page, () => window.__game.state().targets['dialog.next']);
  await keySkipDialogs(page);
  v = await view(page);
  expect(v.attempts).toBe(4);
  expect(v.cards.filter((c) => c.selected)).toHaveLength(1);
  for (const i of v.solution.filter((i) => !v.cards[i].selected)) await keyActivate(page, i);
  await keyActivate(page, 8);
  await waitView(page, () => window.__game.state().save.done.includes('beach'));
  expect((await state(page)).save.stars.beach).toBe(1); // 3 + 4 erros
  await expectClean(page);
});

test('recomeçar a fase mantém o balão do Curupira escrito', async ({ page }) => {
  await openBeach(page);
  for (let run = 0; run < 2; run++) {
    if (run) await goto(page, 'Beach', { skipIntro: true });
    await goToCurupira(page);
    await page.waitForFunction(() => {
      const scene = window.__game.game.scene.getScene('Beach');
      return scene.curupiraBubble.visible && /Faltam 6/.test(scene.curupiraBubble.label.text);
    });
  }
  await expectClean(page);
});

test('capturas da praia e do desafio', async ({ page }, testInfo) => {
  await open(page, { fast: false, rs: 2 });
  await goto(page, 'Beach', {});
  await waitView(page, () => window.__game.state().targets['dialog.next']);
  await tap(page, 'dialog.next');
  await frames(page, 4);
  await shot(page, testInfo, '01-inicio-dialogo');
  await skipDialogs(page);
  await frames(page, 8);
  await shot(page, testInfo, '02-inicio');

  const at = async (x, y, name) => {
    await page.evaluate(([a, b]) => window.__game.teleport(a, b), [x, y]);
    await page.waitForFunction(() => {
      const scene = window.__game.game.scene.getScene('Beach');
      const goal = Math.max(0, Math.min(3800 - 854, scene.player.x - 854 * 0.4));
      return scene.player.body.blocked.down && Math.abs(scene.cameras.main.scrollX - goal) < 2;
    });
    await frames(page, 8);
    await shot(page, testInfo, name);
  };
  await at(430, 402, '03-placa');
  await at(700, 402, '04-caixote');
  await at(1200, 402, '05-empilhados');
  await at(1760, 322, '06-troncos');
  await page.evaluate(() => window.__game.game.scene.getScene('Beach').hitByDrop());
  await frames(page, 6);
  await shot(page, testInfo, '07-coco');
  await at(3480, 402, '08-curupira');

  await page.keyboard.press('e', { delay: 60 });
  await waitView(page, () => window.__game.state().view.dialog);
  await frames(page, 8);
  await shot(page, testInfo, '09-faltam');
  await skipDialogs(page);

  await teleportCollect(page, 6);
  await goToCurupira(page);
  await tap(page, 'beach.talk');
  await waitView(page, () => window.__game.state().view.dialog);
  for (let i = 0; i < 12 && (await state(page)).top === 'Beach'; i++) {
    if ((await state(page)).targets['dialog.next']) await tap(page, 'dialog.next');
    await frames(page, 4);
  }
  await waitTop(page, 'Woodcutters');
  await waitView(page, () => window.__game.state().targets['dialog.next']);
  await frames(page, 8);
  await shot(page, testInfo, '10-nivel1-explicacao');
  await skipDialogs(page);
  let v = await view(page);
  await tap(page, `wood.card${v.solution[0]}`);
  await tap(page, `wood.card${v.cards.findIndex((c) => !c.right)}`);
  await frames(page, 8);
  await shot(page, testInfo, '11-nivel1');
  v = await view(page);
  for (const i of v.solution.filter((i) => !v.cards[i].selected)) await tap(page, `wood.card${i}`);
  await waitView(page, () => window.__game.state().view.level === 2 && window.__game.state().targets['dialog.next']);
  // Completa a 1ª fala, avança e completa a 2ª (a regra do contador).
  for (let i = 0; i < 3; i++) await tap(page, 'dialog.next');
  await shot(page, testInfo, '12-nivel2-regra');
  await skipDialogs(page);
  await frames(page, 8);
  await shot(page, testInfo, '13-nivel2');
  v = await view(page);
  await tap(page, `wood.card${v.solution[0]}`);
  await tap(page, `wood.card${v.cards.findIndex((c) => !c.right)}`);
  await frames(page, 8);
  await shot(page, testInfo, '14-nivel2-marcado');
  await tap(page, 'wood.check');
  await waitView(page, () => window.__game.state().targets['wood.check']?.enabled);
  await frames(page, 8);
  await shot(page, testInfo, '15-nivel2-erro');
  v = await view(page);
  await tap(page, `wood.card${v.cards.findIndex((c) => !c.right && c.selected)}`);
  for (const i of v.solution.filter((i) => !v.cards[i].selected)) await tap(page, `wood.card${i}`);
  await tap(page, 'wood.check');
  await waitView(page, () => window.__game.state().view.counter === 0);
  await frames(page, 8);
  await shot(page, testInfo, '16-nivel2-zero');
  await waitView(page, () => {
    const scene = window.__game.game.scene.getScene('Beach');
    const stars = scene.tweens.getTweens().filter((tw) => tw.targets[0]?.texture?.key?.startsWith('icon-star'));
    return scene.finished && stars.every((tw) => !tw.isPlaying());
  });
  await shot(page, testInfo, '17-concluida');
  await expectClean(page);
});
