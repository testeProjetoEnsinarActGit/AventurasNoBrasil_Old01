// Apoio aos testes e2e. Sempre por condição, nunca por espera fixa.
import { expect } from '@playwright/test';

/**
 * Abre o jogo com ?test=1 e espera ficar pronto. opts.save passa por setSave.
 * rs=1 (padrão) desenha em 854x480 e deixa o teste rápido; capturas de revisão pedem rs: 2.
 */
export async function open(page, { fast = true, seed = 7, save, query = '', rs = 1 } = {}) {
  page.on('pageerror', (error) => {
    throw error;
  });
  const params = `test=1&mute=1&rs=${rs}&seed=${seed}${fast ? '&fast=1' : ''}${query ? `&${query.replace(/^[?&]/, '')}` : ''}`;
  await page.goto(`/?${params}`);
  await page.waitForFunction(() => window.__game?.state().ready);
  if (save) {
    await page.evaluate((patch) => {
      window.__game.setSave(patch);
      window.__game.goto('Menu'); // o menu relê o save
    }, save);
    await waitTop(page, 'Menu');
  }
}

export const state = (page) => page.evaluate(() => window.__game.state());

export const frames = (page, n = 2) => page.evaluate((count) => new Promise((done) => {
  let left = count;
  const tick = () => (--left <= 0 ? done() : requestAnimationFrame(tick));
  requestAnimationFrame(tick);
}), n);

export async function waitTop(page, sceneKey) {
  await page.waitForFunction((key) => window.__game?.state().top === key, sceneKey);
  await frames(page);
}

export async function goto(page, sceneKey, data = {}) {
  await page.evaluate(([key, d]) => window.__game.goto(key, d), [sceneKey, data]);
  await waitTop(page, sceneKey);
}

/** Espera o alvo existir e estar ativo; devolve o centro em pixels da página. */
export async function targetPoint(page, name) {
  await page.waitForFunction((n) => window.__game.state().targets[n]?.enabled, name);
  await frames(page); // a área de toque entra no input no frame seguinte
  return page.evaluate((n) => {
    const r = window.__game.state().targets[n];
    return window.__game.toPage(r.x + r.w / 2, r.y + r.h / 2);
  }, name);
}

export async function tap(page, targetName) {
  const p = await targetPoint(page, targetName);
  await page.mouse.click(p.x, p.y);
}

/** Arrasta do alvo até o ponto lógico (x, y) da tela. */
export async function dragTo(page, targetName, x, y) {
  const from = await targetPoint(page, targetName);
  const to = await page.evaluate(([a, b]) => window.__game.toPage(a, b), [x, y]);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

/** Segura a tecla por `ms` de tempo de JOGO, que não depende da velocidade da máquina. */
export async function hold(page, key, ms) {
  await page.keyboard.down(key);
  await page.evaluate((limit) => new Promise((done) => {
    const { events } = window.__game.game;
    let elapsed = 0;
    const onStep = (time, delta) => {
      elapsed += delta;
      if (elapsed >= limit) {
        events.off('step', onStep);
        done();
      }
    };
    events.on('step', onStep);
  }), ms);
  await page.keyboard.up(key);
}

/** Avança até não haver caixa de diálogo na cena do topo. */
export async function skipDialogs(page) {
  await frames(page);
  for (let i = 0; i < 40; i++) {
    if (!(await state(page)).targets['dialog.next']) return;
    await tap(page, 'dialog.next');
    await frames(page);
  }
  throw new Error('diálogo não fechou');
}

export async function expectClean(page) {
  expect((await state(page)).errors).toEqual([]);
}
