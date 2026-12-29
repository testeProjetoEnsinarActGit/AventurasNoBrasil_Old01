// Rio da Iara (design.md §15): puzzles, interpretador de blocos e solver. Funções puras.

/** Mapa 7x5: `#` pedra, `*` flor, `S` início, `G` alvo. dir: 0 cima, 1 direita, 2 baixo, 3 esquerda. */
export const RIVERS = [
  { slots: 4, cmds: ['F', 'L', 'R'], start: { x: 1, y: 2, dir: 1 }, map: ['.......', '.......', '.S..G..', '.......', '.......'] },
  { slots: 6, cmds: ['F', 'L', 'R'], start: { x: 1, y: 3, dir: 1 }, map: ['...#...', '.....#.', '..#G...', '.S.*.#.', '.......'] },
  { slots: 10, cmds: ['F', 'L', 'R', 'X3'], start: { x: 0, y: 4, dir: 1 }, map: ['.#....G', '....#..', '..#....', '.....#.', 'S..*.#.'] },
  { slots: 11, cmds: ['F', 'L', 'R', 'X3'], start: { x: 0, y: 0, dir: 1 }, map: ['S..*#..', '.##....', '.#..#.#', '..#...*', '#...#.G'] }
];

export const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const MOVES = ['F', 'L', 'R'];

function parse(puzzle) {
  const flowers = [];
  let goal = null;
  puzzle.map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '*') flowers.push(`${x},${y}`);
    if (ch === 'G') goal = { x, y };
  }));
  return { flowers, goal, width: puzzle.map[0].length, height: puzzle.map.length };
}

/** Uma ação (F, L ou R). Devolve o novo estado, ou null em caso de batida. */
function act(puzzle, board, state, cmd) {
  if (cmd === 'L') return { ...state, dir: (state.dir + 3) % 4 };
  if (cmd === 'R') return { ...state, dir: (state.dir + 1) % 4 };
  const x = state.x + STEP[state.dir][0];
  const y = state.y + STEP[state.dir][1];
  if (x < 0 || y < 0 || x >= board.width || y >= board.height || puzzle.map[y][x] === '#') return null;
  const key = `${x},${y}`;
  const got = board.flowers.includes(key) && !state.got.includes(key) ? [...state.got, key] : state.got;
  return { x, y, dir: state.dir, got };
}

const won = (board, state) => state.x === board.goal.x && state.y === board.goal.y && state.got.length === board.flowers.length;

/**
 * Executa o programa. steps: um por ação, com o bloco que a causou e as flores acumuladas ("x,y").
 * Em X3, `block` e `failBlock` apontam o bloco repetido; em `invalid`, failBlock aponta o X3 sem par.
 */
export function runProgram(puzzle, program) {
  const board = parse(puzzle);
  const steps = [];
  let state = { ...puzzle.start, got: [] };
  for (let i = 0; i < program.length; i++) {
    let times = 1;
    if (program[i] === 'X3') {
      if (!MOVES.includes(program[i + 1])) return { outcome: 'invalid', steps, failBlock: i };
      times = 3;
      i += 1;
    } else if (!MOVES.includes(program[i])) {
      return { outcome: 'invalid', steps, failBlock: i };
    }
    for (let n = 0; n < times; n++) {
      state = act(puzzle, board, state, program[i]);
      if (!state) return { outcome: 'crash', steps, failBlock: i };
      steps.push({ ...state, block: i });
      if (won(board, state)) return { outcome: 'solved', steps, failBlock: null };
    }
  }
  return { outcome: 'incomplete', steps, failBlock: null };
}

/** Busca em largura: cada bloco (inclusive X3) custa 1. Devolve o menor programa ou null. */
export function solveRiver(puzzle, cmds = puzzle.cmds, maxCost = 20) {
  const board = parse(puzzle);
  const moves = cmds.filter((c) => MOVES.includes(c));
  const keyOf = (s, repeat) => `${s.x},${s.y},${s.dir},${[...s.got].sort().join(';')},${repeat}`;
  const start = { ...puzzle.start, got: [] };
  const seen = new Set([keyOf(start, false)]);
  let frontier = [{ state: start, repeat: false, path: [] }];
  for (let cost = 1; cost <= maxCost && frontier.length; cost++) {
    const next = [];
    const push = (state, repeat, path) => {
      const key = keyOf(state, repeat);
      if (seen.has(key)) return;
      seen.add(key);
      next.push({ state, repeat, path });
    };
    for (const node of frontier) {
      for (const cmd of moves) {
        const path = [...node.path, cmd];
        let state = node.state;
        for (let n = 0; n < (node.repeat ? 3 : 1) && state; n++) {
          state = act(puzzle, board, state, cmd);
          if (state && won(board, state)) return path;
        }
        if (state) push(state, false, path);
      }
      if (!node.repeat && cmds.includes('X3')) push(node.state, true, [...node.path, 'X3']);
    }
    frontier = next;
  }
  return null;
}
