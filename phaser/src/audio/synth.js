// Sintetizador WebAudio: vozes com envelope, ruído filtrado, ganho mestre, efeitos e notas das músicas.
// Nada aqui cria contexto: toda função recebe (ctx, destino), então roda igual ao vivo, offline e em teste.

export const MAX_VOICES = 12;
export const MAX_MUSIC_VOICES = 9; // o resto fica reservado para os efeitos
export const MUSIC_VOLUME = 0.25;
export const SFX_VOLUME = 0.6;

export const midiToFreq = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** Conta vozes por sobreposição de intervalos, e não por nós criados (o agendador cria com antecedência). */
export function createVoices(max = MAX_VOICES, maxMusic = MAX_MUSIC_VOICES) {
  let list = [];
  const peak = (items, start, end) => Math.max(0, ...[start, ...items.map((v) => v.start).filter((s) => s > start && s < end)]
    .map((at) => items.filter((v) => v.start <= at && v.end > at).length));
  return {
    dropped: 0,
    reserve(start, end, now, owner = null) {
      list = list.filter((v) => v.end > now);
      const full = peak(list, start, end) >= max || (owner !== null && peak(list.filter((v) => v.owner !== null), start, end) >= maxMusic);
      if (full) {
        this.dropped += 1;
        return false;
      }
      list.push({ start, end, owner });
      return true;
    },
    release(owner) {
      list = list.filter((v) => v.owner !== owner);
    }
  };
}

/** Barramentos de música e efeitos -> compressor -> saída (ganho 0 com mute). */
export function createMaster(ctx, { mute = false } = {}) {
  const output = ctx.createGain();
  output.gain.value = mute ? 0 : 1;
  output.connect(ctx.destination);
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 12;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.2;
  compressor.connect(output);
  const bus = (volume) => {
    const gain = ctx.createGain();
    gain.gain.value = volume;
    gain.connect(compressor);
    return gain;
  };
  return { music: bus(MUSIC_VOLUME), sfx: bus(SFX_VOLUME), output };
}

const noiseCache = new WeakMap();
function noiseBuffer(ctx) {
  let buffer = noiseCache.get(ctx);
  if (buffer) return buffer;
  buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 22222;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  noiseCache.set(ctx, buffer);
  return buffer;
}

/** Envelope sem clique: sobe de 0, decai até `sustain` e termina em 0 antes do stop(). */
function envelope(param, t, dur, { gain, attack = 0.008, release = 0.04, sustain = 0.6 }) {
  const a = Math.min(attack, dur * 0.3);
  const r = Math.min(release, dur * 0.5);
  param.value = 0; // o padrão é 1: sem isto, o ruído vaza uma amostra cheia antes do primeiro evento (estalo)
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(gain, t + a);
  param.exponentialRampToValueAtTime(Math.max(0.0001, gain * sustain), t + dur - r);
  param.linearRampToValueAtTime(0, t + dur);
}

function launch(source, nodes, t, dur, offset) {
  source.onended = () => nodes.forEach((n) => n.disconnect());
  if (offset === undefined) source.start(t);
  else source.start(t, offset);
  source.stop(t + dur + 0.02);
  return source;
}

/** Oscilador de `freq` (deslizando até `to`, se houver). `voice` = { voices, owner, onSource }. */
export function tone(ctx, dest, t, opts, voice = {}) {
  const { wave = 'sine', freq, to, dur, cutoff } = opts;
  if (voice.voices && !voice.voices.reserve(t, t + dur, ctx.currentTime, voice.owner ?? null)) return null;
  const osc = ctx.createOscillator();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  const amp = ctx.createGain();
  envelope(amp.gain, t, dur, opts);
  const nodes = [osc, amp];
  if (cutoff) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    osc.connect(filter);
    filter.connect(amp);
    nodes.push(filter);
  } else {
    osc.connect(amp);
  }
  amp.connect(dest);
  voice.onSource?.(osc);
  return launch(osc, nodes, t, dur);
}

/** Ruído branco filtrado. */
export function noise(ctx, dest, t, opts, voice = {}) {
  const { type = 'bandpass', freq, to, q = 1, dur } = opts;
  if (voice.voices && !voice.voices.reserve(t, t + dur, ctx.currentTime, voice.owner ?? null)) return null;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, t);
  if (to) filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  const amp = ctx.createGain();
  envelope(amp.gain, t, dur, opts);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(dest);
  voice.onSource?.(source);
  return launch(source, [source, filter, amp], t, dur, (t * 0.37) % 0.5);
}

// Instrumentos das músicas. A percussão ignora a altura da nota.
export const PERCUSSION = {
  kick: (ctx, d, t, g, v) => tone(ctx, d, t, { freq: 120, to: 55, dur: 0.18, gain: g, attack: 0.004, sustain: 0.1 }, v),
  wood: (ctx, d, t, g, v) => tone(ctx, d, t, { wave: 'triangle', freq: 880, to: 660, dur: 0.07, gain: g, attack: 0.003, sustain: 0.05 }, v),
  shaker: (ctx, d, t, g, v) => noise(ctx, d, t, { type: 'highpass', freq: 5500, dur: 0.07, gain: g, attack: 0.012, sustain: 0.1 }, v),
  ting: (ctx, d, t, g, v, len) => tone(ctx, d, t, { freq: 4186, dur: Math.min(0.25, Math.max(0.05, len)), gain: g, attack: 0.003, sustain: 0.03 }, v)
};

const TIMBRES = {
  sine: { attack: 0.02, release: 0.08, sustain: 0.7 },
  triangle: { attack: 0.012, release: 0.06, sustain: 0.55 },
  square: { attack: 0.02, release: 0.06, sustain: 0.5, cutoff: 1800 },
  sawtooth: { attack: 0.03, release: 0.07, sustain: 0.55, cutoff: 1500 }
};

export function playNote(ctx, dest, t, wave, midi, dur, gain, voice = {}) {
  if (PERCUSSION[wave]) return PERCUSSION[wave](ctx, dest, t, gain, voice, dur);
  return tone(ctx, dest, t, { wave, freq: midiToFreq(midi), dur, gain, ...TIMBRES[wave] }, voice);
}

export const loopSeconds = (song) => (song.bars * (song.beatsPerBar ?? 4) * 60) / song.bpm;

/** Agenda as notas do laço que começam em [from, to). O tempo é absoluto a partir de `origin`: sem deriva e sem rajada. */
export function scheduleSong(ctx, dest, song, origin, from, to, voice = {}) {
  const length = loopSeconds(song);
  const beat = 60 / song.bpm;
  for (let k = Math.max(0, Math.floor((from - origin) / length)); origin + k * length < to; k++) {
    for (const track of song.tracks) {
      for (const [at, midi, len] of track.notes) {
        const t = origin + k * length + at * beat;
        if (t >= from && t < to) playNote(ctx, dest, t, track.wave, midi, len * beat * 0.95, track.gain, voice);
      }
    }
  }
}

// Efeitos. As alturas vêm da pentatônica de Dó, que soa bem sobre todas as músicas.
const seq = (ctx, d, t, v, notes, opts) => notes.forEach(([at, midi, dur]) => tone(ctx, d, t + at, { ...opts, freq: midiToFreq(midi), dur }, v));

export const SFX = {
  click: (c, d, t, v) => tone(c, d, t, { freq: 1047, to: 1319, dur: 0.06, gain: 0.35, sustain: 0.2 }, v),
  jump: (c, d, t, v) => tone(c, d, t, { wave: 'triangle', freq: 262, to: 784, dur: 0.17, gain: 0.4 }, v),
  land: (c, d, t, v) => {
    tone(c, d, t, { freq: 150, to: 70, dur: 0.11, gain: 0.45, sustain: 0.1 }, v);
    noise(c, d, t, { type: 'lowpass', freq: 700, dur: 0.08, gain: 0.25, sustain: 0.1 }, v);
  },
  collect: (c, d, t, v) => seq(c, d, t, v, [[0, 76, 0.09], [0.07, 81, 0.18]], { wave: 'triangle', gain: 0.4 }),
  correct: (c, d, t, v) => seq(c, d, t, v, [[0, 72, 0.14], [0.09, 76, 0.14], [0.18, 79, 0.32]], { wave: 'triangle', gain: 0.4 }),
  // Gentil: duas notas macias que descem uma terça maior, sem dissonância.
  wrong: (c, d, t, v) => seq(c, d, t, v, [[0, 64, 0.18], [0.15, 60, 0.3]], { gain: 0.32, attack: 0.025, release: 0.1 }),
  splat: (c, d, t, v) => {
    noise(c, d, t, { type: 'lowpass', freq: 2200, to: 250, q: 3, dur: 0.24, gain: 0.45, sustain: 0.2 }, v);
    tone(c, d, t + 0.02, { freq: 330, to: 110, dur: 0.18, gain: 0.3 }, v);
  },
  fall: (c, d, t, v) => tone(c, d, t, { wave: 'triangle', freq: 784, to: 196, dur: 0.5, gain: 0.3, attack: 0.02 }, v),
  whoosh: (c, d, t, v) => noise(c, d, t, { freq: 300, to: 2600, q: 1.4, dur: 0.4, gain: 0.95, attack: 0.15, release: 0.15, sustain: 0.8 }, v),
  star: (c, d, t, v) => seq(c, d, t, v, [[0, 79, 0.16], [0.07, 84, 0.16], [0.14, 88, 0.36]], { gain: 0.32 }),
  win: (c, d, t, v) => {
    seq(c, d, t, v, [[0, 72, 0.16], [0.12, 76, 0.16], [0.24, 79, 0.16]], { wave: 'triangle', gain: 0.35 });
    seq(c, d, t, v, [[0.36, 84, 0.8], [0.36, 76, 0.8], [0.36, 79, 0.8]], { wave: 'triangle', gain: 0.22, sustain: 0.4, release: 0.2 });
  },
  step: (c, d, t, v) => tone(c, d, t, { wave: 'triangle', freq: 392, to: 294, dur: 0.06, gain: 0.45, sustain: 0.1 }, v),
  place: (c, d, t, v) => {
    tone(c, d, t, { wave: 'triangle', freq: 523, to: 392, dur: 0.09, gain: 0.4, sustain: 0.1 }, v);
    tone(c, d, t, { freq: 131, dur: 0.12, gain: 0.3, sustain: 0.1 }, v);
  },
  rotate: (c, d, t, v) => seq(c, d, t, v, [[0, 74, 0.06], [0.05, 81, 0.09]], { wave: 'triangle', gain: 0.32 }),
  // Balbucio curto de fala.
  talk: (c, d, t, v) => seq(c, d, t, v, [[0, 69, 0.05], [0.06, 72, 0.05], [0.12, 67, 0.07]], { wave: 'square', cutoff: 1400, gain: 0.14 }),
  unlock: (c, d, t, v) => {
    seq(c, d, t, v, [[0, 67, 0.13], [0.09, 72, 0.13], [0.18, 74, 0.13], [0.27, 76, 0.13], [0.36, 79, 0.45]], { wave: 'triangle', gain: 0.35 });
    noise(c, d, t + 0.3, { type: 'highpass', freq: 6000, dur: 0.45, gain: 0.12, attack: 0.1, release: 0.2 }, v);
  }
};
