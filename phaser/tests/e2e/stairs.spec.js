// Escadaria do Boitatá: arraste com mouse e dedo, teclado, dica e a abertura do portão.
import { expect, test } from '@playwright/test';
import { dragTo, expectClean, frames, goto, open, skipDialogs, state, tap, targetPoint, waitTop } from './helpers.js';
import { rotated } from '../../src/logic/stairs.js';

const view = async (page) => (await state(page)).view;
const shot = (page, testInfo, name) => page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
const shape = (cells) => cells.map(String).sort().join(';');

async function start(page, options, data = { skipIntro: true }) {
  await open(page, options);
  await goto(page, 'Stairs', data);
}

const playing = (page, puzzle) => page.waitForFunction((n) => {
  const v = window.__game.state().view;
  return v.puzzle === n && !v.busy;
}, puzzle);

/** Toca na peça até ela ter a forma pedida. */
async function orient(page, move) {
  for (let i = 0; i < 4; i++) {
    const { t, r } = (await view(page)).pieces[move.piece];
    if (shape(rotated(t, r)) === shape(rotated(t, move.r))) return;
    await tap(page, `stairs.piece${move.piece}`);
    await page.waitForFunction(([i2, old]) => window.__game.state().view.pieces[i2].r !== old, [move.piece, r]);
  }
  throw new Error('peça não girou');
}

/** Ponto lógico onde a primeira célula da peça precisa ficar. */
async function dropPoint(page, move) {
  const v = await view(page);
  const { t, r } = v.pieces[move.piece];
  const [cell] = rotated(t, r);
  return { x: v.origin.x + (move.x + cell[0] + 0.5) * v.cell, y: v.origin.y + (move.y + cell[1] + 0.5) * v.cell };
}

async function fit(page, move) {
  await orient(page, move);
  const to = await dropPoint(page, move);
  await dragTo(page, `stairs.piece${move.piece}`, to.x, to.y);
  await page.waitForFunction((i) => window.__game.state().view.pieces[i].placed || window.__game.state().view.busy, move.piece);
}

async function solve(page) {
  const moves = (await view(page)).solution;
  for (const move of moves) await fit(page, move);
  return moves;
}

const toPage = (page, x, y) => page.evaluate(([a, b]) => window.__game.toPage(a, b), [x, y]);

test('arraste: encaixe inválido, dica e as três escadas até o portão', async ({ page }, testInfo) => {
  test.setTimeout(300_000); // vários arrastes em 1708x960 sem GPU
  await start(page);
  let v = await view(page);
  expect(v).toMatchObject({ puzzle: 1, total: 3, remaining: 6, cell: 40, origin: { x: 60, y: 260 }, busy: false, levelId: 'stairs' });
  await shot(page, testInfo, '01-escada1');

  // Toque sem arrastar não gira na primeira escada.
  await tap(page, 'stairs.piece1');
  await frames(page);
  expect((await view(page)).pieces[1]).toMatchObject({ r: 0, placed: false });

  // Fora da silhueta: prévia inválida e a peça volta, sem punição.
  const from = await targetPoint(page, 'stairs.piece1');
  const bad = await toPage(page, 80, 280);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(bad.x, bad.y, { steps: 6 });
  await page.waitForFunction(() => window.__game.state().view.preview?.ok === false);
  await shot(page, testInfo, '02-previa-invalida');
  await page.mouse.up();
  await frames(page);
  v = await view(page);
  expect(v).toMatchObject({ remaining: 6, bulbs: 3, errors: 0, preview: null });

  // Ímã: soltar perto (12 px fora) encaixa, e tocar na peça encaixada a devolve.
  const [first] = v.solution;
  const near = await dropPoint(page, first);
  await dragTo(page, `stairs.piece${first.piece}`, near.x + 12, near.y - 11);
  await page.waitForFunction((i) => window.__game.state().view.pieces[i].placed, first.piece);
  await tap(page, `stairs.piece${first.piece}`);
  await page.waitForFunction((i) => !window.__game.state().view.pieces[i].placed, first.piece);

  // Dica: a primeira e a segunda são de graça, a terceira custa uma lâmpada.
  await tap(page, 'stairs.hint');
  await shot(page, testInfo, '03-dica');
  await tap(page, 'stairs.hint');
  expect((await view(page)).bulbs).toBe(3);
  await tap(page, 'stairs.hint');
  await page.waitForFunction(() => window.__game.state().view.bulbs === 2);

  // Beco sem saída: a peça pequena impede fechar, e Limpar resolve.
  await fit(page, { piece: 2, r: 0, x: 1, y: 2 });
  expect((await view(page)).solution).toBeNull();
  await tap(page, 'stairs.hint');
  await frames(page, 4);
  await shot(page, testInfo, '04-sem-saida');
  await tap(page, 'stairs.clear');
  await page.waitForFunction(() => window.__game.state().view.remaining === 6);

  await solve(page);
  await playing(page, 2);
  expect((await view(page)).remaining).toBe(10);
  await shot(page, testInfo, '05-escada2');
  await solve(page);
  await playing(page, 3);
  v = await view(page);
  expect(v).toMatchObject({ remaining: 21, origin: { x: 60, y: 140 } });
  expect(v.pieces).toHaveLength(7);
  await shot(page, testInfo, '06-escada3');

  // Prévia válida no meio do arraste.
  const [move, ...rest] = v.solution;
  await orient(page, move);
  const to = await dropPoint(page, move);
  const a = await targetPoint(page, `stairs.piece${move.piece}`);
  const b = await toPage(page, to.x + 9, to.y - 7);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 8 });
  await page.waitForFunction(() => window.__game.state().view.preview?.ok === true);
  await frames(page, 12);
  await shot(page, testInfo, '07-previa-valida');
  await page.mouse.up();
  await page.waitForFunction((i) => window.__game.state().view.pieces[i].placed, move.piece);
  for (const m of rest) await fit(page, m);

  await page.waitForFunction(() => window.__game.state().save.done.includes('stairs'));
  expect((await state(page)).save.stars.stairs).toBe(3);
  await waitTop(page, 'Story');
  await expectClean(page);
});

test('teclado: resolve a primeira escada e gira peça na segunda', async ({ page }, testInfo) => {
  await start(page);
  const press = async (key) => {
    await page.keyboard.press(key, { delay: 40 });
    await frames(page);
  };
  // Enter em lugar inválido devolve a peça sem punição; Backspace também.
  await press('Digit2');
  await press('Enter');
  expect(await view(page)).toMatchObject({ remaining: 6, errors: 0, cursor: null });
  await press('Digit1');
  await press('Backspace');
  expect((await view(page)).cursor).toBeNull();
  // Peça levada pelo teclado e tocada na vaga volta a ser desenhada na bandeja.
  await press('Digit1');
  await tap(page, 'stairs.piece0');
  await frames(page, 4);
  const box = await page.evaluate(() => window.__game.game.scene.getScene('Stairs').pieces[0].box.x);
  expect(box).toBeGreaterThan(358);

  const moves = (await view(page)).solution;
  for (const move of moves) {
    await press(`Digit${move.piece + 1}`);
    for (let i = 0; i < move.x; i++) await press('ArrowRight');
    for (let i = 0; i < move.y; i++) await press('ArrowDown');
    expect((await view(page)).cursor).toMatchObject({ piece: move.piece, x: move.x, y: move.y });
    if (move === moves.at(-1)) await shot(page, testInfo, 'teclado-cursor');
    await press('Enter');
  }
  await playing(page, 2);
  await press('Digit3');
  await press('KeyR');
  expect((await view(page)).pieces[2].r).toBe(1);
  await press('Backspace');
  await tap(page, 'stairs.rotate');
  await page.waitForFunction(() => window.__game.state().view.pieces[2].r === 2);
  await expectClean(page);
});

test.describe('dedo', () => {
  test.use({ hasTouch: true });

  test('a peça arrastada com o dedo fica acima dele e encaixa', async ({ page }, testInfo) => {
    await start(page);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, point) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [{ x: point.x, y: point.y }] : [] });

    const [move] = (await view(page)).solution;
    const v = await view(page);
    const { t, r } = v.pieces[move.piece];
    const cells = rotated(t, r);
    const height = Math.max(...cells.map((c) => c[1])) + 1;
    // O dedo fica 28 px abaixo da base da peça; na horizontal, segura a primeira célula.
    const finger = {
      x: v.origin.x + (move.x + cells[0][0] + 0.5) * v.cell,
      y: v.origin.y + (move.y + height) * v.cell + 28
    };
    const from = await targetPoint(page, `stairs.piece${move.piece}`);
    const to = await toPage(page, finger.x, finger.y);
    await touch('touchStart', from);
    await frames(page);
    for (let i = 1; i <= 6; i++) await touch('touchMove', { x: from.x + ((to.x - from.x) * i) / 6, y: from.y + ((to.y - from.y) * i) / 6 });
    await page.waitForFunction(() => window.__game.state().view.preview?.ok === true);
    await frames(page, 12);
    await shot(page, testInfo, 'dedo-peca-acima');
    await touch('touchEnd');
    await page.waitForFunction((i) => window.__game.state().view.pieces[i].placed, move.piece);
    await expectClean(page);
  });
});

test('diálogo do Boitatá e o clímax, quadro a quadro', async ({ page }, testInfo) => {
  test.setTimeout(420_000);
  await start(page, { fast: false, rs: 2 }, {});
  await page.waitForFunction(() => window.__game.state().targets['dialog.next']);
  await frames(page, 45);
  await shot(page, testInfo, 'dialogo');
  await skipDialogs(page);

  for (const puzzle of [1, 2, 3]) {
    await playing(page, puzzle);
    await solve(page);
    if (puzzle === 3) break;
  }
  const slow = { timeout: 120_000 };
  await page.waitForFunction(() => window.__game.state().view.phase === 'climb', null, slow);
  await page.waitForFunction(() => window.__game.state().view.phase === 'top', null, slow);
  await frames(page, 3);
  await shot(page, testInfo, 'climax-0-topo');
  for (const [phase, name, wait] of [['light', 'climax-1-luz', 10], ['open', 'climax-2-aberto', 8], ['city', 'climax-3-cidade', 24]]) {
    await page.waitForFunction((p) => window.__game.state().view.phase === p, phase, slow);
    await frames(page, wait);
    await shot(page, testInfo, name);
  }
  await page.waitForFunction(() => window.__game.state().view.finished, null, slow);
  await frames(page, 8);
  await shot(page, testInfo, 'climax-4-estrelas');
  expect((await state(page)).save.done).toContain('stairs');
  await expectClean(page);
});
