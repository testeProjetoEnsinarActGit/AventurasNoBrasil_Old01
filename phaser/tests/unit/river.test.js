import assert from 'node:assert/strict';
import test from 'node:test';
import { RIVERS, runProgram, solveRiver } from '../../src/logic/river.js';

const p = (s) => s.split(' ');
const SOLUTIONS = ['F F F', 'F F L F', 'X3 F L F X3 F R X3 F', 'X3 F R X3 F L X3 F R F'].map(p);
const clone = () => structuredClone(RIVERS);

test('são 4 puzzles 7x5 com início no S e um alvo', () => {
  assert.equal(RIVERS.length, 4);
  for (const { map, start } of RIVERS) {
    assert.equal(map.length, 5);
    assert.ok(map.every((row) => row.length === 7));
    assert.equal(map[start.y][start.x], 'S');
    assert.equal(map.join('').split('G').length, 2);
  }
});

test('custos mínimos 3, 4, 9 e 10, dentro do limite de blocos', () => {
  const found = RIVERS.map((r) => solveRiver(r));
  assert.deepEqual(found.map((s) => s.length), [3, 4, 9, 10]);
  found.forEach((s, i) => {
    assert.ok(s.length <= RIVERS[i].slots);
    assert.equal(runProgram(RIVERS[i], s).outcome, 'solved');
  });
});

test('sem X3 os puzzles 3 e 4 custam 12 e 13, acima do limite', () => {
  for (const [i, cost] of [[2, 12], [3, 13]]) {
    const s = solveRiver(RIVERS[i], ['F', 'L', 'R']);
    assert.equal(s.length, cost);
    assert.ok(cost > RIVERS[i].slots);
    assert.equal(solveRiver(RIVERS[i], ['F', 'L', 'R'], RIVERS[i].slots), null);
  }
});

test('soluções do contrato vencem com todas as flores', () => {
  SOLUTIONS.forEach((program, i) => {
    const r = runProgram(RIVERS[i], program);
    assert.equal(r.outcome, 'solved');
    assert.equal(r.failBlock, null);
    assert.equal(r.steps.at(-1).got.length, RIVERS[i].map.join('').split('*').length - 1);
  });
});

test('crash aponta o bloco culpado (pedra, borda e dentro do X3)', () => {
  const first = runProgram(RIVERS[1], p('F F F F'));
  assert.equal(first.outcome, 'crash');
  assert.equal(first.failBlock, 3);
  const border = runProgram(RIVERS[0], p('L F F F'));
  assert.deepEqual([border.outcome, border.failBlock, border.steps.length], ['crash', 3, 3]);
  const repeated = runProgram(RIVERS[2], p('L X3 F X3 F'));
  assert.deepEqual([repeated.outcome, repeated.failBlock], ['crash', 4]);
  const immediate = runProgram(RIVERS[3], p('L F'));
  assert.deepEqual([immediate.outcome, immediate.failBlock, immediate.steps.length], ['crash', 1, 1]);
});

test('incomplete: programa vazio, curto ou no alvo sem a flor', () => {
  assert.equal(runProgram(RIVERS[0], []).outcome, 'incomplete');
  assert.deepEqual([runProgram(RIVERS[0], p('F')).outcome, runProgram(RIVERS[0], p('F')).failBlock], ['incomplete', null]);
  const noFlower = runProgram(RIVERS[1], p('L F F R F F R F'));
  assert.equal(noFlower.outcome, 'incomplete');
  assert.deepEqual([noFlower.steps.at(-1).x, noFlower.steps.at(-1).y], [3, 2]);
});

test('invalid: X3 no fim ou seguido de X3', () => {
  const end = runProgram(RIVERS[2], p('F X3'));
  assert.deepEqual([end.outcome, end.failBlock, end.steps.length], ['invalid', 1, 1]);
  const twice = runProgram(RIVERS[2], p('X3 X3 F'));
  assert.deepEqual([twice.outcome, twice.failBlock], ['invalid', 0]);
});

test('vence no instante em que chega: o resto do programa não roda', () => {
  const extra = runProgram(RIVERS[0], p('F F F L X3'));
  assert.deepEqual([extra.outcome, extra.steps.length], ['solved', 3]);
  const mid = runProgram(RIVERS[0], p('F X3 F'));
  assert.deepEqual([mid.outcome, mid.steps.length], ['solved', 3]);
});

test('funções puras: não alteram puzzle nem programa', () => {
  const before = clone();
  const program = [...SOLUTIONS[2]];
  runProgram(RIVERS[2], program);
  solveRiver(RIVERS[2]);
  assert.deepEqual(RIVERS, before);
  assert.deepEqual(program, SOLUTIONS[2]);
});
