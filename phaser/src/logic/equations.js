// Contas sem eval(). Sinais tipográficos: − (U+2212) e ×.
/** @typedef {{text:string, result:number}} Equation */
const MINUS = '\u2212';
const TIMES = '\u00d7';

export function evaluate(text) {
  const tokens = String(text).match(/\d+|[+\u2212\u00d7-]/g) ?? [];
  const terms = [Number(tokens[0])];
  const ops = [];
  for (let i = 1; i < tokens.length; i += 2) {
    const n = Number(tokens[i + 1]);
    if (tokens[i] === TIMES) terms[terms.length - 1] *= n;
    else {
      ops.push(tokens[i]);
      terms.push(n);
    }
  }
  return ops.reduce((acc, op, i) => (op === '+' ? acc + terms[i + 1] : acc - terms[i + 1]), terms[0]);
}

const range = (min, max) => Array.from({ length: Math.max(0, max - min + 1) }, (_, i) => min + i);

function sums(result, maxResult) {
  if (result > maxResult) return [];
  return range(1, result - 1).map((a) => `${a} + ${result - a}`);
}

function subtractions(result, maxMinuend) {
  return range(1, maxMinuend - result).map((b) => `${result + b} ${MINUS} ${b}`);
}

function products(result, maxFactor) {
  return range(1, maxFactor)
    .filter((a) => result % a === 0 && result / a >= 1 && result / a <= maxFactor)
    .map((a) => `${a} ${TIMES} ${result / a}`);
}

function threeTerms(result) {
  const out = [];
  for (let a = 1; a <= 20; a++) {
    for (let b = 1; b <= 12; b++) {
      const c1 = result - a - b;
      if (c1 >= 1 && c1 <= 20) out.push(`${a} + ${b} + ${c1}`);
      const c2 = a + b - result;
      if (c2 >= 1 && c2 <= 20) out.push(`${a} + ${b} ${MINUS} ${c2}`);
      const c3 = result - a + b;
      if (a - b >= 0 && c3 >= 1 && c3 <= 20) out.push(`${a} ${MINUS} ${b} + ${c3}`);
    }
  }
  return out;
}

/** Formas permitidas por dificuldade, agrupadas por operação. */
function families(result, difficulty) {
  let groups;
  if (difficulty <= 1) groups = [sums(result, 10)];
  else if (difficulty === 2) groups = [sums(result, 20), result <= 20 ? subtractions(result, 20) : []];
  else if (difficulty === 3) groups = [sums(result, 50), result <= 50 ? subtractions(result, 50) : [], products(result, 5)];
  else groups = [threeTerms(result), products(result, 9)];
  return groups.filter((g) => g.length > 0);
}

function fallbackSum(rng, result) {
  if (result < 2) return `0 + ${result}`;
  const a = rng.int(1, result - 1);
  return `${a} + ${result - a}`;
}

export function makeEquation(rng, result, difficulty) {
  const groups = families(result, difficulty);
  const text = groups.length ? rng.pick(rng.pick(groups)) : fallbackSum(rng, result);
  return { text, result };
}

export function distinctEquations(rng, result, difficulty, n) {
  const texts = new Set(rng.shuffle(families(result, difficulty).flat()));
  // Resultado pequeno demais para a dificuldade: completa com somas e subtrações.
  for (let a = 0; texts.size < n && a <= result; a++) texts.add(`${a} + ${result - a}`);
  for (let b = 1; texts.size < n; b++) texts.add(`${result + b} ${MINUS} ${b}`);
  return [...texts].slice(0, n).map((text) => ({ text, result }));
}

export function distractor(rng, result, difficulty, avoid = []) {
  const taken = new Set([...avoid, result]);
  // Distância de 1 a 5; só alarga se avoid ocupar todos os números próximos.
  for (let reach = 5; ; reach += 5) {
    const options = range(Math.max(0, result - reach), result + reach).filter((v) => !taken.has(v));
    if (options.length) return rng.pick(options);
  }
}
