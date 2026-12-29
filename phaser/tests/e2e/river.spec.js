// Rio da Iara (design.md §15).
import { expect, test } from '@playwright/test';
import { expectClean, frames, goto, open, skipDialogs, state, tap } from './helpers.js';

const shot = (page, testInfo, name) => page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
const view = async (page) => (await state(page)).view;
const p = (s) => s.split(' ');
const SOLUTIONS = ['F F F', 'F F L F', 'X3 F L F X3 F R X3 F', 'X3 F R X3 F L X3 F R F'].map(p);
const KEY = { F: 'ArrowUp', L: 'ArrowLeft', R: 'ArrowRight', X3: '3' };

const wait = (page, fn, arg) => page.waitForFunction(fn, arg);
const ready = (page, puzzle) => wait(page, (n) => {
  const v = window.__game.state().view;
  return v.puzzle === n && !v.running;
}, puzzle);
const stopped = (page, outcome) => wait(page, (o) => {
  const v = window.__game.state().view;
  return !v.running && v.outcome === o;
}, outcome);

async function openRiver(page, options, data = { skipIntro: true }) {
  await open(page, options);
  await goto(page, 'River', data);
  const failed = (await state(page)).loadFailures.map((f) => f.module);
  expect(failed.filter((m) => /river/.test(m))).toEqual([]);
}

async function build(page, program) {
  for (const cmd of program) await tap(page, `river.${cmd}`);
  expect((await view(page)).program).toEqual(program);
}

/** Espera o passo `rep` do 3x e congela a cena para a captura sair no instante certo. */
async function shotRepeat(page, testInfo, rep, block, name) {
  await wait(page, ([r, b]) => {
    const v = window.__game.state().view;
    if (v.repeatStep !== r || v.activeBlock !== b) return false;
    window.__game.game.scene.pause('River');
    return true;
  }, [rep, block]);
  await frames(page);
  await shot(page, testInfo, name);
  await page.evaluate(() => window.__game.game.scene.resume('River'));
}

/** Resolve os puzzles de `from` até `to` por toque. */
async function solve(page, from, to) {
  for (let n = from; n <= to; n++) {
    await ready(page, n);
    await skipDialogs(page);
    await build(page, SOLUTIONS[n - 1]);
    await tap(page, 'river.run');
    if (n < 4) await ready(page, n + 1);
  }
}

test('as quatro soluções por toque concluem a fase', async ({ page }, testInfo) => {
  test.slow();
  await openRiver(page, {}, {});
  await shot(page, testInfo, 'intro');
  await skipDialogs(page);
  await shot(page, testInfo, 'puzzle1');
  await solve(page, 1, 2);
  await ready(page, 3);
  await shot(page, testInfo, 'dialogo-3x');
  await skipDialogs(page);
  await build(page, SOLUTIONS[2]);
  await tap(page, 'river.run');
  await wait(page, () => {
    if (window.__game.state().view.outcome !== 'solved') return false;
    window.__game.game.scene.pause('River');
    return true;
  });
  await frames(page);
  await shot(page, testInfo, 'vitoria');
  await page.evaluate(() => window.__game.game.scene.resume('River'));
  await ready(page, 4);
  await skipDialogs(page);
  await build(page, SOLUTIONS[3]);
  await shot(page, testInfo, 'puzzle4-cheio');
  await tap(page, 'river.run');
  await wait(page, () => window.__game.state().save.done.includes('river'));
  await expectClean(page);
});

test('puzzle 1 só com o teclado', async ({ page }) => {
  await openRiver(page);
  await page.keyboard.press('3'); // não existe neste puzzle
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Backspace');
  expect((await view(page)).program).toEqual([]);
  for (const cmd of SOLUTIONS[0]) await page.keyboard.press(KEY[cmd]);
  expect((await view(page)).program).toEqual(SOLUTIONS[0]);
  await page.keyboard.press('Enter');
  await ready(page, 2);
  await expectClean(page);
});

test('batida mantém o programa e marca o bloco; três batidas devolvem as lâmpadas', async ({ page }, testInfo) => {
  await openRiver(page);
  const program = p('L F F F');
  await build(page, program);
  await tap(page, 'river.run');
  await stopped(page, 'crash');
  let v = await view(page);
  expect(v).toMatchObject({ program, failBlock: 3, bulbs: 2, errors: 1, canoe: { x: 1, y: 2, dir: 1 } });
  await shot(page, testInfo, 'batida');
  await tap(page, 'river.run');
  await stopped(page, 'crash');
  await tap(page, 'river.run');
  await wait(page, () => window.__game.state().targets['dialog.next']?.enabled);
  await skipDialogs(page);
  v = await view(page);
  expect(v).toMatchObject({ puzzle: 1, program, bulbs: 3, errors: 3, running: false });
  await expectClean(page);
});

test('remover um bloco, limpar, incompleto e dicas', async ({ page }, testInfo) => {
  await openRiver(page);
  await build(page, p('F L R'));
  await tap(page, 'river.slot1');
  expect((await view(page)).program).toEqual(p('F R'));
  await tap(page, 'river.clear');
  expect((await view(page)).program).toEqual([]);
  await build(page, p('F'));
  await tap(page, 'river.run');
  await stopped(page, 'incomplete');
  expect(await view(page)).toMatchObject({ program: ['F'], bulbs: 3, errors: 0, failBlock: null });
  await tap(page, 'river.hint');
  expect((await view(page)).hint).toEqual({ index: 1, cmd: 'F' });
  await shot(page, testInfo, 'dica');
  await tap(page, 'river.L'); // bloco errado no lugar do segundo "Frente"
  await tap(page, 'river.hint');
  expect((await view(page)).hint).toEqual({ index: 1, cmd: 'F' });
  await shot(page, testInfo, 'dica-troca');
  expect((await view(page)).bulbs).toBe(3);
  await tap(page, 'river.hint');
  expect(await view(page)).toMatchObject({ bulbs: 2, errors: 1 });
  await expectClean(page);
});

test('3x: repetição visível na quebra de linha, incompleta e inválida', async ({ page }, testInfo) => {
  test.slow(); // muitos toques; a máquina divide a GPU com outros testes
  await openRiver(page);
  await page.evaluate(() => window.__game.game.scene.getScene('River').loadPuzzle(2));
  await ready(page, 3);
  await skipDialogs(page);
  await build(page, p('F X3'));
  await shot(page, testInfo, '3x-sem-par');
  await tap(page, 'river.run');
  await stopped(page, 'invalid');
  expect(await view(page)).toMatchObject({ failBlock: 1, bulbs: 3, errors: 0 });
  await shot(page, testInfo, '3x-invalido');
  await tap(page, 'river.clear');
  await build(page, p('L R L R L X3 R'));
  await tap(page, 'river.run');
  await shotRepeat(page, testInfo, 2, 6, '3x-rodando');
  await stopped(page, 'incomplete');
  await tap(page, 'river.clear');
  await build(page, p('X3 F'));
  await tap(page, 'river.run');
  await shotRepeat(page, testInfo, 3, 1, '3x-andando');
  await stopped(page, 'incomplete');
  await expectClean(page);
});
