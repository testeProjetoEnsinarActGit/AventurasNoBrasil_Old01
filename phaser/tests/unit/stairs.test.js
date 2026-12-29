import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  SHAPES, STAIRS, canPlace, createBoard, isSolved, place, remaining, remove, rotated, solveStairs, targetCells
} from '../../src/logic/stairs.js';

const shape = (cells) => cells.map(String).sort().join(' ');
const apply = (board, moves) => moves.reduce((b, m) => place(b, m.piece, m.r, m.x, m.y), board);
const types = (puzzle) => (moves) => moves.map((m) => [puzzle.pieces[m.piece].t, m.r, m.x, m.y]);

test('4 giros voltam à forma inicial e não mudam o número de blocos', () => {
  for (const t of Object.keys(SHAPES)) {
    assert.deepEqual(rotated(t, 4), rotated(t, 0), t);
    for (let r = 0; r < 4; r++) {
      const cells = rotated(t, r);
      assert.equal(cells.length, SHAPES[t].length);
      assert.equal(Math.min(...cells.map((c) => c[0])), 0);
      assert.equal(Math.min(...cells.map((c) => c[1])), 0);
    }
  }
  assert.deepEqual(rotated('I3', 1), [[0, 0], [0, 1], [0, 2]]);
});

test('silhueta: 6, 10 e 21 células', () => {
  assert.deepEqual(STAIRS.map((p) => targetCells(p.n).length), [6, 10, 21]);
  assert.deepEqual(targetCells(2), [[0, 1], [1, 1], [1, 0]]);
});

test('encaixe inválido é recusado e o tabuleiro não muda', () => {
  const board = createBoard(STAIRS[0]);
  assert.equal(canPlace(board, 1, 0, 0, 0), false); // fora da silhueta
  assert.equal(canPlace(board, 1, 0, 1, 2), false); // passa da borda
  assert.equal(canPlace(board, 9, 0, 0, 2), false); // peça inexistente
  assert.equal(place(board, 1, 0, 0, 0), board);
  const filled = place(board, 1, 0, 0, 2);
  assert.equal(board.placed.length, 0, 'place não altera o original');
  assert.equal(remaining(filled), 3);
  assert.equal(canPlace(filled, 2, 0, 1, 2), false); // sobre outra peça
  assert.equal(canPlace(filled, 1, 0, 0, 2), false); // peça já usada
  assert.equal(remaining(remove(filled, 1)), 6);
  assert.equal(filled.placed.length, 1, 'remove não altera o original');
});

test('soluções do contrato resolvem os três puzzles', () => {
  const contract = [
    [['V3', 3, 1, 0], ['I3', 0, 0, 2]],
    [['I3', 1, 3, 0], ['L4', 0, 2, 1], ['V3', 3, 0, 2]],
    [['V3', 3, 4, 0], ['I2', 0, 3, 2], ['L4', 3, 3, 2], ['S4', 1, 2, 3], ['T4', 2, 0, 4], ['O4', 0, 4, 4]]
  ];
  contract.forEach((moves, i) => {
    const puzzle = STAIRS[i];
    const board = apply(createBoard(puzzle), moves.map(([t, r, x, y]) => ({ piece: puzzle.pieces.findIndex((p) => p.t === t), r, x, y })));
    assert.equal(board.placed.length, moves.length, `puzzle ${i + 1}: todas cabem`);
    assert.ok(isSolved(board), `puzzle ${i + 1}`);
  });
});

test('solver completa cada puzzle, com peça sobrando, em menos de 50 ms', () => {
  for (const puzzle of STAIRS) {
    const start = performance.now();
    const moves = solveStairs(createBoard(puzzle));
    const ms = performance.now() - start;
    assert.ok(moves, types(puzzle)(moves ?? []).join());
    assert.ok(moves.length < puzzle.pieces.length, 'sobra pelo menos uma peça');
    assert.ok(isSolved(apply(createBoard(puzzle), moves)));
    assert.ok(ms < 50, `${ms.toFixed(1)} ms`);
  }
});

test('sem rotação o solver usa só o giro inicial', () => {
  for (const m of solveStairs(createBoard(STAIRS[0]))) assert.equal(m.r, STAIRS[0].pieces[m.piece].r);
});

test('solver continua de um tabuleiro parcial', () => {
  for (const puzzle of STAIRS) {
    const [first] = solveStairs(createBoard(puzzle));
    const board = apply(createBoard(puzzle), [first]);
    const rest = solveStairs(board);
    assert.ok(rest.every((m) => m.piece !== first.piece));
    assert.ok(isSolved(apply(board, rest)));
  }
});

test('tabuleiro sem saída devolve null, também em menos de 50 ms', () => {
  // I2 no primeiro puzzle: sobram 4 células e só há peças de 3.
  assert.equal(solveStairs(place(createBoard(STAIRS[0]), 2, 0, 1, 2)), null);
  // Terceiro puzzle: isola o primeiro degrau, que nenhuma peça cobre sozinho.
  let board = createBoard(STAIRS[2]);
  board = place(board, 1, 0, 1, 5);
  assert.equal(board.placed.length, 1);
  const start = performance.now();
  assert.equal(solveStairs(board), null);
  assert.ok(performance.now() - start < 50);
});

test('tabuleiro completo não pede mais peças', () => {
  const board = apply(createBoard(STAIRS[1]), solveStairs(createBoard(STAIRS[1])));
  assert.deepEqual(solveStairs(board), []);
});

test('rotações repetidas têm a mesma forma', () => {
  assert.equal(shape(rotated('O4', 0)), shape(rotated('O4', 1)));
  assert.equal(shape(rotated('I2', 0)), shape(rotated('I2', 2)));
});
