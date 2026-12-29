// Escadaria do Boitatá (design.md §16): formas, rotação, encaixe e solver. Funções puras.
export const SHAPES = { // [x,y]
  I2: [[0, 0], [1, 0]], I3: [[0, 0], [1, 0], [2, 0]], I4: [[0, 0], [1, 0], [2, 0], [3, 0]],
  V3: [[0, 0], [0, 1], [1, 1]], O4: [[0, 0], [1, 0], [0, 1], [1, 1]],
  L4: [[0, 0], [0, 1], [0, 2], [1, 2]], J4: [[1, 0], [1, 1], [1, 2], [0, 2]],
  T4: [[0, 0], [1, 0], [2, 0], [1, 1]], S4: [[1, 0], [2, 0], [0, 1], [1, 1]]
};

export const STAIRS = [
  { n: 3, rotate: false, pieces: [{ t: 'V3', r: 3 }, { t: 'I3', r: 0 }, { t: 'I2', r: 0 }] },
  { n: 4, rotate: true, pieces: [{ t: 'V3', r: 0 }, { t: 'I3', r: 0 }, { t: 'L4', r: 0 }, { t: 'O4', r: 0 }] },
  { n: 6, rotate: true, pieces: [{ t: 'V3', r: 0 }, { t: 'I2', r: 0 }, { t: 'L4', r: 0 }, { t: 'O4', r: 0 }, { t: 'J4', r: 0 }, { t: 'T4', r: 0 }, { t: 'S4', r: 0 }] }
];

/** Gira r vezes e encosta em (0,0). Mantém a ordem das células: rotated(t,r)[0] é o ponto agarrado. */
export function rotated(t, r) {
  let cells = SHAPES[t];
  for (let i = 0; i < (((r % 4) + 4) % 4); i++) cells = cells.map(([x, y]) => [-y, x]);
  const minX = Math.min(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - minX, y - minY]);
}

export function targetCells(n) {
  const cells = [];
  for (let x = 0; x < n; x++) {
    for (let h = 0; h <= x; h++) cells.push([x, n - 1 - h]);
  }
  return cells;
}

export function createBoard(puzzle) {
  return { puzzle, placed: [] };
}

const key = (x, y) => `${x},${y}`;

function occupied(board) {
  const set = new Set();
  for (const p of board.placed) {
    for (const [cx, cy] of rotated(board.puzzle.pieces[p.piece].t, p.r)) set.add(key(p.x + cx, p.y + cy));
  }
  return set;
}

const inside = (n, x, y) => x >= 0 && x < n && y >= n - 1 - x && y < n;

export function canPlace(board, piece, r, x, y) {
  const def = board.puzzle.pieces[piece];
  if (!def || !Number.isInteger(x) || !Number.isInteger(y) || board.placed.some((p) => p.piece === piece)) return false;
  const used = occupied(board);
  return rotated(def.t, r).every(([cx, cy]) => inside(board.puzzle.n, x + cx, y + cy) && !used.has(key(x + cx, y + cy)));
}

/** Devolve um tabuleiro novo, ou o mesmo quando a peça não cabe. */
export function place(board, piece, r, x, y) {
  if (!canPlace(board, piece, r, x, y)) return board;
  return { puzzle: board.puzzle, placed: [...board.placed, { piece, r, x, y }] };
}

export function remove(board, piece) {
  if (!board.placed.some((p) => p.piece === piece)) return board;
  return { puzzle: board.puzzle, placed: board.placed.filter((p) => p.piece !== piece) };
}

export function remaining(board) {
  return targetCells(board.puzzle.n).length - occupied(board).size;
}

export function isSolved(board) {
  return remaining(board) === 0;
}

/** Giros que dão formas diferentes. Sem rotação, só o giro inicial. */
function orientations(puzzle, piece) {
  const { t, r } = puzzle.pieces[piece];
  const seen = new Set();
  const out = [];
  for (const turn of puzzle.rotate ? [0, 1, 2, 3] : [r]) {
    const cells = rotated(t, turn);
    const shape = cells.map(([x, y]) => key(x, y)).sort().join(';');
    if (seen.has(shape)) continue;
    seen.add(shape);
    out.push({ r: turn, cells });
  }
  return out;
}

/** Encaixes que completam o tabuleiro atual (peças podem sobrar), ou null. */
export function solveStairs(board) {
  const { puzzle } = board;
  const { n } = puzzle;
  const used = occupied(board);
  const empty = targetCells(n).filter(([x, y]) => !used.has(key(x, y)));
  const free = puzzle.pieces.map((_, i) => i).filter((i) => !board.placed.some((p) => p.piece === i));
  const turns = new Map(free.map((i) => [i, orientations(puzzle, i)]));
  const taken = new Set();
  const moves = [];

  const search = () => {
    const first = empty.find(([x, y]) => !used.has(key(x, y)));
    if (!first) return true;
    for (const piece of free) {
      if (taken.has(piece)) continue;
      for (const { r, cells } of turns.get(piece)) {
        for (const [ax, ay] of cells) {
          const x = first[0] - ax;
          const y = first[1] - ay;
          if (!cells.every(([cx, cy]) => inside(n, x + cx, y + cy) && !used.has(key(x + cx, y + cy)))) continue;
          const keys = cells.map(([cx, cy]) => key(x + cx, y + cy));
          keys.forEach((k) => used.add(k));
          taken.add(piece);
          moves.push({ piece, r, x, y });
          if (search()) return true;
          moves.pop();
          taken.delete(piece);
          keys.forEach((k) => used.delete(k));
        }
      }
    }
    return false;
  };

  return search() ? moves : null;
}
