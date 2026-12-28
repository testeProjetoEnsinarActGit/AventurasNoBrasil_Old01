// Stub da fundação (G9 implementa o som). Guarda o estado sem tocar nada.
const data = { unlocked: false, music: null, musicEnabled: true, sfxEnabled: true, lastSfx: null };

export const audio = {
  unlock() { data.unlocked = true; },
  playSfx(name) { data.lastSfx = name; },
  playMusic(name) { data.music = name; },
  stopMusic() { data.music = null; },
  setMusicEnabled(b) { data.musicEnabled = !!b; },
  setSfxEnabled(b) { data.sfxEnabled = !!b; },
  suspend() {},
  resume() {},
  state() { return { ...data }; }
};
