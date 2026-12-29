import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PHYS } from '../../src/constants.js';
import { GEO, buildAbyss, islandX, optionX, simulateJump, swapOptions } from '../../src/logic/abyss.js';
import { evaluate } from '../../src/logic/equations.js';
import { maxSkip } from '../../src/logic/motion.js';
import { createRng } from '../../src/logic/rng.js';

const rightSlot = (step) => step.options.find((o) => o.right).slot;

test('500 sementes: uma opção certa, valores diferentes e posição que varia', () => {
  for (let seed = 0; seed < 500; seed++) {
    const steps = buildAbyss(createRng(seed));
    assert.equal(steps.length, GEO.steps);
    assert.deepEqual(steps.map((s) => s.difficulty), [1, 1, 1, 2, 2, 2, 3, 3, 4, 4]);
    assert.deepEqual(steps.filter((s) => s.swap).map((s) => s.index), [2, 5, 8]);
    assert.equal(new Set(steps.map((s) => s.eq.text)).size, GEO.steps);
    for (const step of steps) {
      assert.deepEqual(step.options.map((o) => o.slot), ['near', 'far']);
      assert.equal(step.options.filter((o) => o.right).length, 1);
      assert.notEqual(step.options[0].value, step.options[1].value);
      assert.ok(step.options.every((o) => Number.isInteger(o.value) && o.value >= 0));
      assert.equal(evaluate(step.eq.text), step.eq.result, step.eq.text);
      assert.equal(step.options.find((o) => o.right).value, step.eq.result);
      // A conta em si fica mais difícil, não só o rótulo.
      const numbers = step.eq.text.match(/\d+/g).map(Number);
      const big = Math.max(...numbers);
      const times = step.eq.text.includes('×');
      if (step.difficulty >= 2) assert.ok(numbers.every((n) => n >= 2), step.eq.text);
      if (step.difficulty === 2) assert.ok(big > 10, step.eq.text);
      if (step.difficulty === 3) assert.ok(times || big > 20, step.eq.text);
      if (step.difficulty === 4) assert.ok(numbers.length === 3 || (times && big > 5), step.eq.text);
    }
    // Antes da troca e como a criança responde (depois da troca).
    for (const slots of [steps.map(rightSlot), steps.map((s) => rightSlot(s.swap ? swapOptions(s) : s))]) {
      for (let i = 2; i < slots.length; i++) assert.ok(!(slots[i] === slots[i - 1] && slots[i] === slots[i - 2]), `semente ${seed}: ${slots}`);
    }
  }
});

test('swapOptions troca os números de placa sem alterar o original', () => {
  const [step] = buildAbyss(createRng(3));
  const swapped = swapOptions(step);
  assert.deepEqual(swapped.options.map((o) => o.slot), ['near', 'far']);
  assert.deepEqual(swapped.options.map((o) => o.value), step.options.map((o) => o.value).reverse());
  assert.deepEqual(swapped.options.map((o) => o.right), step.options.map((o) => o.right).reverse());
  assert.deepEqual(swapOptions(swapped), step);
});

test('geometria: ilha, duas placas lado a lado e salto direto impossível', () => {
  for (let i = 0; i < GEO.steps; i++) {
    assert.equal(optionX(i, 'near') - (islandX(i) + GEO.islandW), GEO.gap);
    assert.equal(optionX(i, 'far') - (optionX(i, 'near') + GEO.optionW), GEO.between);
    assert.equal(islandX(i + 1) - (optionX(i, 'far') + GEO.optionW), GEO.gap);
  }
  assert.ok(maxSkip(PHYS) < GEO.pitch - GEO.islandW);
  assert.ok(islandX(GEO.steps) + GEO.islandW < GEO.worldW);
});

const platforms = (i) => [
  { id: 'island', x: islandX(i), w: GEO.islandW, y: GEO.topY },
  { id: 'near', x: optionX(i, 'near'), w: GEO.optionW, y: GEO.topY },
  { id: 'far', x: optionX(i, 'far'), w: GEO.optionW, y: GEO.topY },
  { id: 'next', x: islandX(i + 1), w: GEO.islandW, y: GEO.topY }
];
// Saídas possíveis: do apoio mais à esquerda até o fim do coyote.
const takeoffs = (x, w) => {
  const out = [];
  for (let c = x - PHYS.BODY_W / 2 + 1; c <= x + w + PHYS.BODY_W / 2 + (PHYS.SPEED * PHYS.COYOTE_MS) / 1000; c++) out.push(c);
  return out;
};
const widest = (hits, id) => hits.reduce((acc, hit) => {
  acc.run = hit === id ? acc.run + 1 : 0;
  acc.best = Math.max(acc.best, acc.run);
  return acc;
}, { run: 0, best: 0 }).best;

for (const fps of [30, 60]) {
  test(`pulo a ${fps} fps: as duas opções têm faixa de 60 px e a ilha seguinte fica fora`, () => {
    for (let i = 0; i < GEO.steps; i++) {
      const hits = takeoffs(islandX(i), GEO.islandW).map((c) => simulateJump(c, 1 / fps, platforms(i), PHYS));
      for (const id of ['near', 'far']) assert.ok(widest(hits, id) >= 60, `${id}: ${widest(hits, id)} px`);
      assert.ok(!hits.includes('next'));
      // Sem as opções no caminho, também não há salto direto.
      const direct = platforms(i).filter((p) => p.id === 'island' || p.id === 'next');
      assert.ok(takeoffs(islandX(i), GEO.islandW).every((c) => simulateJump(c, 1 / fps, direct, PHYS) !== 'next'));
    }
  });

  test(`pulo a ${fps} fps: das duas opções se chega à ilha seguinte`, () => {
    for (const slot of ['near', 'far']) {
      const center = optionX(0, slot) + GEO.optionW / 2;
      assert.equal(simulateJump(center, 1 / fps, platforms(0), PHYS), 'next');
    }
  });
}

test('depois do fim do coyote não há pulo', () => {
  const beyond = islandX(0) + GEO.islandW + PHYS.BODY_W / 2 + (PHYS.SPEED * PHYS.COYOTE_MS) / 1000 + 1;
  assert.equal(simulateJump(beyond, 1 / 60, platforms(0).slice(0, 1), PHYS), null);
});
