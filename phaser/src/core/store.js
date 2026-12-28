// Progresso em localStorage, com cópia em memória quando o navegador bloqueia o acesso.
import { defaultSave, parseSave } from '../logic/save.js';

const KEY = 'aventuras-no-brasil/save/v1';
let memory = null;

const clone = (s) => ({ ...s, stars: { ...s.stars }, done: [...s.done], settings: { ...s.settings } });

function load() {
  if (memory) return memory;
  try {
    memory = parseSave(globalThis.localStorage.getItem(KEY));
  } catch {
    memory = defaultSave();
  }
  return memory;
}

function write(save) {
  memory = clone(save);
  try {
    globalThis.localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // Sem armazenamento: o progresso vale até fechar a página.
  }
  return clone(memory);
}

export const store = {
  get: () => clone(load()),
  update: (fn) => write(fn(clone(load()))),
  reset: () => write({ ...defaultSave(), settings: { ...load().settings } })
};
