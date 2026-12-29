// Regras dos dois níveis dos lenhadores (design.md §13). Funções puras, estado imutável.
import { distractor, makeEquation } from './equations.js';

/** @typedef {{text:string, result:number, right:boolean, bag?:number}} Card */

const sum = (list) => list.reduce((a, b) => a + b, 0);

/** Conta com texto ainda não usado na rodada. */
function freshEquation(rng, result, used) {
  for (let tries = 0; tries < 60; tries++) {
    const { text } = makeEquation(rng, result, rng.int(1, 2));
    if (!used.has(text)) {
      used.add(text);
      return text;
    }
  }
  return null;
}

function makeCards(rng, target, rightCount, wrongCount) {
  const used = new Set();
  const cards = [];
  while (cards.length < rightCount) {
    const text = freshEquation(rng, target, used);
    if (text) cards.push({ text, result: target, right: true });
  }
  // 0 e 1 ficam de fora para não gerar contas como "0 + 1".
  const avoid = [0, 1];
  while (cards.length < rightCount + wrongCount) {
    const result = distractor(rng, target, 2, avoid);
    const text = freshEquation(rng, result, used);
    if (!text) continue;
    avoid.push(result);
    cards.push({ text, result, right: false });
  }
  return cards;
}

export function createLevel1(rng) {
  const target = rng.int(5, 10);
  const cards = rng.shuffle(makeCards(rng, target, 3, 3));
  return { target, cards, rightCount: 3, maxErrors: 3, picked: [], hits: 0, errors: 0 };
}

/** outcome: 'hit' | 'miss' | 'repeat' | 'solved' | 'failed' */
export function pickLevel1(st, i) {
  const picked = st.picked ?? [];
  const over = (st.hits ?? 0) >= st.rightCount || (st.errors ?? 0) >= st.maxErrors;
  if (over || picked.includes(i) || !st.cards[i]) return { st, outcome: 'repeat' };
  const right = st.cards[i].right;
  const next = { ...st, picked: [...picked, i], hits: (st.hits ?? 0) + (right ? 1 : 0), errors: (st.errors ?? 0) + (right ? 0 : 1) };
  if (right) return { st: next, outcome: next.hits >= st.rightCount ? 'solved' : 'hit' };
  return { st: next, outcome: next.errors >= st.maxErrors ? 'failed' : 'miss' };
}

const randomBag = (rng) => rng.int(1, 6) * (rng.next() < 0.5 ? -1 : 1);

/** `size` sacolas negativas, de -1 a -6, que somam -start. */
function solutionBags(rng, start, size) {
  for (;;) {
    const bags = Array.from({ length: size - 1 }, () => rng.int(1, 6));
    const last = start - sum(bags);
    if (last >= 1 && last <= 6) return [...bags, last].map((v) => -v);
  }
}

export function createLevel2(rng) {
  const target = rng.int(5, 10);
  const start = rng.int(4, 8);
  const cards = makeCards(rng, target, 5, 3);
  for (;;) {
    const solution = solutionBags(rng, start, rng.int(2, 3));
    const right = [...solution];
    while (right.length < 5) right.push(randomBag(rng));
    // Um cartão sozinho não pode zerar, nem as cinco contas certas juntas.
    if (right.includes(-start) || start + sum(right) === 0) continue;
    const mixed = cards.map((c, i) => ({ ...c, bag: i < 5 ? right[i] : randomBag(rng) }));
    return { target, start, cards: rng.shuffle(mixed), attempts: 4, errors: 0 };
  }
}

/** outcome: 'empty' | 'wrongMath' | 'notZero' | 'solved' | 'failed' */
export function checkLevel2(st, indexes) {
  const chosen = [...new Set(indexes)].filter((i) => st.cards[i]);
  const total = st.start + sum(chosen.map((i) => st.cards[i].bag));
  const wrong = chosen.filter((i) => !st.cards[i].right);
  if (!chosen.length) return { st, outcome: 'empty', total, wrong };
  if (st.attempts <= 0) return { st, outcome: 'failed', total, wrong };
  if (!wrong.length && total === 0) return { st, outcome: 'solved', total, wrong };
  const next = { ...st, attempts: st.attempts - 1, errors: (st.errors ?? 0) + 1 };
  const outcome = next.attempts <= 0 ? 'failed' : wrong.length ? 'wrongMath' : 'notZero';
  return { st: next, outcome, total, wrong };
}

/** Menor seleção válida (índices em ordem) ou null. */
export function solveLevel2(st) {
  const right = st.cards.map((c, i) => (c.right ? i : -1)).filter((i) => i >= 0);
  let best = null;
  for (let mask = 1; mask < 1 << right.length; mask++) {
    const chosen = right.filter((_, k) => mask & (1 << k));
    if (best && chosen.length >= best.length) continue;
    if (st.start + sum(chosen.map((i) => st.cards[i].bag)) === 0) best = chosen;
  }
  return best;
}
