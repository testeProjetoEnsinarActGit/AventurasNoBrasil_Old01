import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate } from '../../src/logic/equations.js';
import { createRng } from '../../src/logic/rng.js';
import { checkLevel2, createLevel1, createLevel2, pickLevel1, solveLevel2 } from '../../src/logic/woodcutters.js';

const freeze = (value) => {
  if (value && typeof value === 'object') Object.values(value).forEach(freeze);
  return Object.freeze(value);
};

function checkCards(st) {
  assert.ok(st.target >= 5 && st.target <= 10);
  assert.equal(new Set(st.cards.map((c) => c.text)).size, st.cards.length, 'contas repetidas');
  for (const c of st.cards) {
    assert.equal(evaluate(c.text), c.result, c.text);
    assert.equal(c.right, c.result === st.target, c.text);
    assert.ok(!/\b0\b/.test(c.text), c.text);
  }
}

test('nível 1: 500 sementes com 6 cartões e 3 certos', () => {
  for (let seed = 0; seed < 500; seed++) {
    const st = createLevel1(createRng(seed));
    checkCards(st);
    assert.equal(st.cards.length, 6);
    assert.equal(st.cards.filter((c) => c.right).length, 3);
    assert.equal(st.rightCount, 3);
    assert.equal(st.maxErrors, 3);
  }
});

test('nível 1: hit, miss, repeat, solved e failed sem mudar o estado anterior', () => {
  const start = freeze(createLevel1(createRng(1)));
  const right = start.cards.map((c, i) => (c.right ? i : -1)).filter((i) => i >= 0);
  const wrong = start.cards.map((c, i) => (c.right ? -1 : i)).filter((i) => i >= 0);

  let r = pickLevel1(start, right[0]);
  assert.equal(r.outcome, 'hit');
  assert.equal(start.hits, 0);
  assert.equal(pickLevel1(freeze(r.st), right[0]).outcome, 'repeat');
  r = pickLevel1(r.st, right[1]);
  r = pickLevel1(r.st, right[2]);
  assert.equal(r.outcome, 'solved');
  assert.equal(r.st.hits, 3);
  assert.equal(pickLevel1(r.st, wrong[0]).outcome, 'repeat');

  let m = pickLevel1(start, wrong[0]);
  assert.equal(m.outcome, 'miss');
  m = pickLevel1(m.st, wrong[1]);
  m = pickLevel1(m.st, wrong[2]);
  assert.equal(m.outcome, 'failed');
  assert.equal(m.st.errors, 3);
  assert.equal(pickLevel1(m.st, right[0]).outcome, 'repeat');
});

test('nível 2: 500 sementes sempre têm solução de 2 ou 3 cartões', () => {
  for (let seed = 0; seed < 500; seed++) {
    const st = createLevel2(createRng(seed));
    checkCards(st);
    assert.equal(st.cards.length, 8);
    assert.equal(st.cards.filter((c) => c.right).length, 5);
    assert.ok(st.start >= 4 && st.start <= 8);
    assert.equal(st.attempts, 4);
    for (const c of st.cards) assert.ok(Number.isInteger(c.bag) && c.bag !== 0 && Math.abs(c.bag) <= 6);

    const solution = solveLevel2(st);
    assert.ok(solution && solution.length >= 2 && solution.length <= 3, `semente ${seed}`);
    assert.equal(checkLevel2(st, solution).outcome, 'solved');

    const allRight = st.cards.map((c, i) => (c.right ? i : -1)).filter((i) => i >= 0);
    assert.notEqual(checkLevel2(st, allRight).total, 0);
  }
});

// Exemplo do design.md §13.
const card = (text, bag) => ({ text, result: evaluate(text), right: evaluate(text) === 7, bag });
const example = freeze({
  target: 7,
  start: 5,
  attempts: 4,
  cards: [
    card('3 + 4', -3), card('9 − 2', -2), card('5 + 2', 4), card('1 + 6', -1), card('10 − 3', 2),
    card('4 + 4', -5), card('8 − 2', 1), card('3 + 5', -4)
  ]
});

test('nível 2: exemplo do contrato', () => {
  const solved = checkLevel2(example, [0, 1]);
  assert.equal(solved.outcome, 'solved');
  assert.equal(solved.total, 0);
  assert.equal(solved.st.attempts, 4);

  const off = checkLevel2(example, [0, 3]);
  assert.equal(off.outcome, 'notZero');
  assert.equal(off.total, 1);
  assert.equal(off.st.attempts, 3);
  assert.equal(off.st.errors, 1);
  assert.equal(example.attempts, 4);
  assert.deepEqual(solveLevel2(example), [0, 1]);
});

test('nível 2: empty, wrongMath, failed e sem solução', () => {
  const empty = checkLevel2(example, []);
  assert.equal(empty.outcome, 'empty');
  assert.equal(empty.st, example);

  // 5 − 5 = 0, mas a conta 4 + 4 está errada.
  const math = checkLevel2(example, [5]);
  assert.equal(math.outcome, 'wrongMath');
  assert.equal(math.total, 0);
  assert.deepEqual(math.wrong, [5]);
  assert.equal(math.st.attempts, 3);

  let st = example;
  let last;
  for (let i = 0; i < 4; i++) {
    last = checkLevel2(st, [2]);
    st = last.st;
  }
  assert.equal(last.outcome, 'failed');
  assert.equal(last.total, 9);
  assert.equal(st.attempts, 0);
  assert.equal(st.errors, 4);
  assert.equal(checkLevel2(st, [0, 1]).outcome, 'failed');

  assert.equal(solveLevel2({ start: 5, cards: [card('3 + 4', 2)] }), null);
});
