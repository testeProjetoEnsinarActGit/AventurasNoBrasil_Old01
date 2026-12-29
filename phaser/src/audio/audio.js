// Áudio do jogo: agendador, volumes e ciclo de vida. Sem WebAudio, toda chamada vira operação vazia.
import { flags } from '../core/flags.js';
import { SONGS } from './songs.js';
import { createMaster, createVoices, loopSeconds, scheduleSong, SFX } from './synth.js';

export const LOOKAHEAD_S = 0.2;
export const TICK_MS = 50;
const START_DELAY_S = 0.06;
const FADE_S = 0.08;

export function createAudio(deps = {}) {
  const data = { unlocked: false, music: null, musicEnabled: true, sfxEnabled: true, lastSfx: null };
  const voices = createVoices();
  const lastAt = {};
  let ctx = null;
  let master = null;
  let failed = false;
  let hidden = false;
  let song = null; // música tocando: { name, gain, sources, origin, next }
  let paused = null; // posição guardada ao esconder a aba: { name, position }
  let timer = null;
  let faded = null; // canal anterior: solta do mixer na troca seguinte, já em silêncio

  const quiet = (fn) => {
    try {
      const result = fn();
      result?.catch?.(() => {});
    } catch {
      // Som é enfeite: nenhuma falha de áudio pode parar o jogo.
    }
  };

  function open() {
    if (ctx || failed) return;
    const Context = deps.AudioContext ?? globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) return;
    try {
      ctx = new Context();
      master = createMaster(ctx, { mute: deps.mute ?? flags.mute });
    } catch {
      ctx = null;
      failed = true;
    }
  }

  function tick() {
    if (!song) return;
    quiet(() => {
      const from = Math.max(song.next, ctx.currentTime); // atraso do navegador: pula o passado, sem rajada
      const to = ctx.currentTime + LOOKAHEAD_S;
      if (to <= from) return;
      scheduleSong(ctx, song.gain, SONGS[song.name], song.origin, from, to, {
        voices,
        owner: song.gain,
        onSource: (source) => {
          const { sources } = song;
          sources.add(source);
          source.addEventListener?.('ended', () => sources.delete(source));
        }
      });
      song.next = to;
    });
  }

  function start(name) {
    const gain = ctx.createGain();
    gain.connect(master.music);
    const resumed = paused?.name === name ? paused.position : 0;
    const origin = ctx.currentTime + START_DELAY_S - resumed;
    song = { name, gain, sources: new Set(), origin, next: ctx.currentTime };
    paused = null;
    tick();
    timer = (deps.setInterval ?? globalThis.setInterval)(tick, TICK_MS);
  }

  /** Para a música e cancela o que já estava agendado. `fade` = segundos de saída (0 corta). */
  function stop(fade = FADE_S) {
    if (!song) return;
    const { gain, sources } = song;
    song = null;
    (deps.clearInterval ?? globalThis.clearInterval)(timer);
    timer = null;
    voices.release(gain);
    quiet(() => faded?.disconnect());
    faded = gain;
    quiet(() => {
      const end = ctx.currentTime + fade;
      if (fade) {
        gain.gain.setValueAtTime(1, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, end);
      } else {
        gain.disconnect();
      }
      sources.forEach((source) => source.stop(end));
    });
  }

  /** Faz a música que toca bater com o pedido e com as configurações. */
  function sync() {
    const wanted = ctx && !hidden && data.musicEnabled && Object.hasOwn(SONGS, data.music ?? '') ? data.music : null;
    if (song && song.name !== wanted) stop();
    if (wanted && !song) quiet(() => start(wanted));
  }

  return {
    unlock() {
      data.unlocked = true;
      open();
      if (!ctx || hidden) return;
      if (ctx.state !== 'running') quiet(() => ctx.resume());
      sync();
    },
    playSfx(name) {
      data.lastSfx = name;
      if (!ctx || hidden || !data.sfxEnabled || ctx.state !== 'running' || !Object.hasOwn(SFX, name)) return;
      const now = ctx.currentTime;
      if (now - lastAt[name] < 0.03) return; // o mesmo efeito duas vezes no mesmo instante só soaria mais alto
      lastAt[name] = now;
      quiet(() => SFX[name](ctx, master.sfx, now + 0.005, { voices }));
    },
    playMusic(name) {
      data.music = name;
      sync();
    },
    stopMusic() {
      data.music = null;
      paused = null;
      sync();
    },
    setMusicEnabled(b) {
      data.musicEnabled = !!b;
      sync();
    },
    setSfxEnabled(b) {
      data.sfxEnabled = !!b;
    },
    suspend() {
      hidden = true;
      if (!ctx) return;
      if (song) {
        const length = loopSeconds(SONGS[song.name]);
        paused = { name: song.name, position: Math.max(0, ctx.currentTime - song.origin) % length };
        stop(0);
      }
      quiet(() => ctx.suspend());
    },
    resume() {
      hidden = false;
      if (!ctx) return;
      quiet(() => ctx.resume());
      sync();
    },
    state() {
      return { ...data };
    }
  };
}

export const audio = createAudio();
