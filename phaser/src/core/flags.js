// Parâmetros da URL, lidos uma vez: ?test=1&fast=1&mute=1&seed=7
const params = new URLSearchParams(globalThis.location?.search ?? '');
const seed = Number.parseInt(params.get('seed') ?? '', 10);

export const flags = Object.freeze({
  test: params.get('test') === '1',
  fast: params.get('fast') === '1',
  mute: params.get('mute') === '1',
  seed: Number.isNaN(seed) ? null : seed
});

/** Use em todo tween, delay e fade que não seja física. */
export function dur(ms) {
  return flags.fast ? Math.max(1, ms * 0.1) : ms;
}

export function nextSeed() {
  return flags.seed ?? Date.now() >>> 0;
}
