// window.__game: estado consultável pelos testes (design.md §10).
import { W, H } from '../constants.js';
import { flags } from './flags.js';
import { store } from './store.js';
import { audio } from '../audio/audio.js';

export const loadFailures = [];
export const missingTextures = [];
const errors = [];

globalThis.addEventListener?.('error', (e) => errors.push(String(e.message)));
globalThis.addEventListener?.('unhandledrejection', (e) => errors.push(String(e.reason?.message ?? e.reason)));

export function reportFailure(module, error) {
  loadFailures.push({ module, message: String(error?.message ?? error) });
  console.warn(`Falha em ${module}:`, error);
}

export function installTestHook(game) {
  const active = () => game.scene.scenes.filter((s) => s.sys.isActive());
  const top = () => active().at(-1);

  const hook = {
    version: '1.0.0',
    game,
    state() {
      const scene = top();
      const scenes = active().map((s) => s.sys.settings.key);
      return {
        ready: scenes.length > 0 && !scenes.includes('Boot'),
        scenes,
        paused: game.scene.scenes.filter((s) => s.sys.isPaused()).map((s) => s.sys.settings.key),
        top: scene?.sys.settings.key ?? null,
        view: scene?.getTestState?.() ?? {},
        targets: scene?.targetRects?.() ?? {},
        save: store.get(),
        audio: audio.state(),
        missingTextures: [...missingTextures],
        loadFailures: [...loadFailures],
        errors: [...errors]
      };
    },
    toPage(x, y) {
      const rect = game.canvas.getBoundingClientRect();
      return { x: rect.left + (x / W) * rect.width, y: rect.top + (y / H) * rect.height };
    }
  };

  if (flags.test) {
    hook.goto = (key, data = {}) => {
      for (const s of game.scene.scenes) {
        if (s.sys.isActive() || s.sys.isPaused()) game.scene.stop(s.sys.settings.key);
      }
      game.scene.bringToTop(key);
      game.scene.start(key, { ...data });
    };
    hook.setSave = (patch = {}) => {
      const save = store.update((s) => ({
        ...s,
        ...patch,
        stars: { ...s.stars, ...patch.stars },
        settings: { ...s.settings, ...patch.settings }
      }));
      audio.setMusicEnabled(save.settings.music);
      audio.setSfxEnabled(save.settings.sfx);
      return save;
    };
    hook.teleport = (x, y) => {
      const player = [...active()].reverse().find((s) => s.player)?.player;
      player?.body.reset(x, y);
    };
  }

  globalThis.__game = hook;
}
