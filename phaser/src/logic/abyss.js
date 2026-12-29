// Plano do Abismo do Saci: geometria, travessias e simulação do pulo (design.md §14).
import { distractor, makeEquation } from './equations.js';

export const GEO = { islandW: 160, optionW: 70, gap: 50, between: 30, pitch: 430, firstX: 80, topY: 320, steps: 10, worldW: 4860, deathY: 540 };

const DIFFICULTY = [1, 1, 1, 2, 2, 2, 3, 3, 4, 4];
const SWAPS = [2, 5, 8];
// Resultados que a dificuldade sabe montar (d4: três termos ou produto até 9×9).
const RESULTS = { 1: [3, 10], 2: [5, 20], 3: [8, 25], 4: [10, 36] };

/** @typedef {{ index:number, eq:{text:string,result:number}, options:{slot:'near'|'far', value:number, right:boolean}[], swap:boolean, difficulty:1|2|3|4 }} Step */

/** Recusa conta fácil demais para a travessia, para a dificuldade crescer de verdade. */
function tooEasy(text, difficulty) {
  if (difficulty < 2) return false;
  const numbers = text.match(/\d+/g).map(Number);
  if (numbers.some((n) => n < 2)) return true;
  const times = text.includes('\u00d7');
  if (difficulty === 2) return Math.max(...numbers) <= 10;
  if (difficulty === 3) return !times && Math.max(...numbers) <= 20;
  return numbers.length < 3 && !(times && Math.max(...numbers) > 5);
}

const tripled = (slots) => slots.some((s, i) => i >= 2 && s === slots[i - 1] && s === slots[i - 2]);

/** Posição certa de cada travessia, antes da troca. Vale a regra antes e depois da troca. */
function rightSlots(rng) {
  for (;;) {
    const before = DIFFICULTY.map(() => rng.int(0, 1));
    const after = before.map((slot, i) => (SWAPS.includes(i) ? 1 - slot : slot));
    if (!tripled(before) && !tripled(after)) return before;
  }
}

export function buildAbyss(rng) {
  const slots = rightSlots(rng);
  const used = new Set();
  return DIFFICULTY.map((difficulty, index) => {
    let eq;
    do eq = makeEquation(rng, rng.int(...RESULTS[difficulty]), difficulty);
    while (used.has(eq.text) || tooEasy(eq.text, difficulty));
    used.add(eq.text);
    const wrong = distractor(rng, eq.result, difficulty);
    const options = ['near', 'far'].map((slot, i) => ({ slot, value: i === slots[index] ? eq.result : wrong, right: i === slots[index] }));
    return { index, eq, options, swap: SWAPS.includes(index), difficulty };
  });
}

/** Os números mudam de placa; as posições near e far ficam. */
export function swapOptions(step) {
  const [a, b] = step.options;
  return { ...step, options: [{ ...b, slot: a.slot }, { ...a, slot: b.slot }] };
}

export const islandX = (i) => GEO.firstX + GEO.pitch * i;

export function optionX(i, slot) {
  const near = islandX(i) + GEO.islandW + GEO.gap;
  return slot === 'near' ? near : near + GEO.optionW + GEO.between;
}

/** Pulo cheio em velocidade máxima, com a mesma integração do Arcade. Devolve o id do pouso ou null. */
export function simulateJump(centerX, dtSec, platforms, phys) {
  const half = phys.BODY_W / 2;
  const over = (x, p) => x + half > p.x && x - half < p.x + p.w;
  let from = platforms.find((p) => over(centerX, p));
  let y = from?.y;
  if (!from) {
    // Coyote: já saiu da borda, caiu um pouco e ainda pode pular.
    from = platforms.filter((p) => p.x + p.w + half <= centerX).sort((a, b) => b.x + b.w - (a.x + a.w))[0];
    if (!from) return null;
    const t = (centerX - (from.x + from.w + half)) / phys.SPEED;
    if (t > phys.COYOTE_MS / 1000) return null;
    y = from.y + (phys.GRAVITY * t * t) / 2;
  }
  const floor = Math.max(...platforms.map((p) => p.y)) + 200;
  let x = centerX;
  let vy = -phys.JUMP;
  while (y < floor) {
    const before = y;
    vy = Math.min(vy + phys.GRAVITY * dtSec, phys.MAX_FALL);
    y += vy * dtSec;
    x += phys.SPEED * dtSec;
    if (vy > 0) {
      const landing = platforms.find((p) => before <= p.y && y >= p.y && over(x, p));
      if (landing) return landing.id;
    }
  }
  return null;
}
