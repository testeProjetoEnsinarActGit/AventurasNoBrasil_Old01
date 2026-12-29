// Áudio: dados musicais, nomes do contrato e máquina de estados com AudioContext falso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audio, createAudio, LOOKAHEAD_S } from '../../src/audio/audio.js';
import { SONGS } from '../../src/audio/songs.js';
import { createVoices, loopSeconds, MAX_VOICES, PERCUSSION, scheduleSong, SFX } from '../../src/audio/synth.js';

const SFX_NAMES = 'click jump land collect correct wrong splat fall whoosh star win step place rotate talk unlock'.split(' ');
const SONG_NAMES = 'menu beach abyss river stairs victory'.split(' ');
const WAVES = ['sine', 'triangle', 'square', 'sawtooth', ...Object.keys(PERCUSSION)];
const beats = (song) => song.bars * song.beatsPerBar;

function fakeAudio() {
  const sources = [];
  const contexts = [];
  class Param {
    value = 1;
    setValueAtTime() {}
    linearRampToValueAtTime() {}
    exponentialRampToValueAtTime(v) {
      assert.ok(v > 0, 'rampa exponencial não aceita 0');
    }
  }
  const node = (extra = {}) => ({ connect() {}, disconnect() {}, ...extra });
  const source = (extra) => {
    const s = node({
      startAt: null,
      stopAt: null,
      start(t) { s.startAt = t; },
      stop(t) { s.stopAt = t; },
      ...extra
    });
    sources.push(s);
    return s;
  };
  class Context {
    currentTime = 0;
    sampleRate = 8000;
    state = 'running';
    destination = node();
    constructor() { contexts.push(this); }
    createGain() { return node({ gain: new Param() }); }
    createOscillator() { return source({ frequency: new Param() }); }
    createBufferSource() { return source({}); }
    createBiquadFilter() { return node({ frequency: new Param(), Q: new Param() }); }
    createDynamicsCompressor() { return node({ threshold: new Param(), knee: new Param(), ratio: new Param(), attack: new Param(), release: new Param() }); }
    createBuffer(channels, length) { const d = new Float32Array(length); return { getChannelData: () => d }; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
  }
  const timers = new Map();
  let id = 0;
  const api = createAudio({
    AudioContext: Context,
    setInterval: (fn) => (timers.set(++id, fn), id),
    clearInterval: (key) => timers.delete(key)
  });
  return {
    api,
    sources,
    contexts,
    timers,
    get ctx() { return contexts[0]; },
    advance(seconds) {
      contexts[0].currentTime += seconds;
      for (const fn of timers.values()) fn();
    }
  };
}

test('efeitos: todos os nomes do contrato existem', () => {
  assert.deepEqual(Object.keys(SFX).sort(), [...SFX_NAMES].sort());
});

test('músicas: nomes completos, laço de pelo menos 16 tempos e duas trilhas', () => {
  assert.deepEqual(Object.keys(SONGS).sort(), [...SONG_NAMES].sort());
  for (const [name, song] of Object.entries(SONGS)) {
    assert.ok(song.bpm >= 60 && song.bpm <= 160, name);
    assert.ok(beats(song) >= 16, name);
    assert.ok(song.tracks.length >= 2, name);
  }
});

test('músicas: notas válidas, na escala e dentro do laço', () => {
  for (const [name, song] of Object.entries(SONGS)) {
    for (const { wave, role, gain, notes } of song.tracks) {
      assert.ok(WAVES.includes(wave), `${name} ${wave}`);
      assert.ok(gain > 0 && gain <= 1, `${name} ${role}`);
      assert.ok(notes.length > 0, `${name} ${role}`);
      for (const [at, note, len] of notes) {
        const where = `${name} ${role} tempo ${at}`;
        assert.ok(at >= 0 && len > 0 && at + len <= beats(song) + 1e-9, where);
        assert.ok(Number.isInteger(note) && note >= 36 && note <= 96, where);
        if (role !== 'percussion') assert.ok(song.scale.includes(note % 12), where);
      }
    }
  }
});

test('músicas: sem segunda menor, trítono ou sétima maior com o acompanhamento nos tempos fortes', () => {
  for (const [name, song] of Object.entries(SONGS)) {
    const sounding = (role, beat) => song.tracks.filter((t) => t.role === role)
      .flatMap((t) => t.notes.filter(([at, , len]) => at <= beat && at + len > beat).map((n) => n[1]));
    const strong = song.beatsPerBar === 3 ? 3 : 2;
    for (let beat = 0; beat < beats(song); beat += strong) {
      for (const high of sounding('melody', beat)) {
        for (const low of [...sounding('bass', beat), ...sounding('chords', beat)]) {
          const interval = (((high - low) % 12) + 12) % 12;
          assert.ok(![1, 6, 11].includes(interval), `${name} tempo ${beat}: ${high} sobre ${low}`);
        }
      }
    }
  }
});

test('músicas: dois laços cabem no limite de vozes, sem perder nota', () => {
  for (const [name, song] of Object.entries(SONGS)) {
    const fake = fakeAudio();
    fake.api.unlock();
    const voices = createVoices();
    scheduleSong(fake.ctx, {}, song, 0, 0, 2 * loopSeconds(song) - 1e-6, { voices, owner: 'música' });
    assert.equal(voices.dropped, 0, name);
    assert.equal(fake.sources.length, 2 * song.tracks.reduce((sum, t) => sum + t.notes.length, 0), name);
  }
});

test(`vozes: no máximo ${MAX_VOICES} ao mesmo tempo`, () => {
  const voices = createVoices();
  for (let i = 0; i < MAX_VOICES; i++) assert.equal(voices.reserve(0, 1, 0), true);
  assert.equal(voices.reserve(0.5, 1.5, 0), false);
  assert.equal(voices.reserve(1, 2, 0), true, 'depois que terminam, liberam');
});

test('sem AudioContext nenhuma chamada gera erro', () => {
  for (const name of SFX_NAMES) audio.playSfx(name);
  audio.unlock();
  for (const name of SONG_NAMES) audio.playMusic(name);
  audio.suspend();
  audio.resume();
  audio.stopMusic();
  assert.deepEqual(audio.state(), { unlocked: true, music: null, musicEnabled: true, sfxEnabled: true, lastSfx: 'unlock' });
});

test('AudioContext que falha no construtor vira operação vazia', () => {
  const api = createAudio({ AudioContext: class { constructor() { throw new Error('bloqueado'); } } });
  assert.doesNotThrow(() => { api.playMusic('menu'); api.unlock(); api.unlock(); api.playSfx('click'); api.suspend(); api.resume(); });
});

test('antes do unlock só guarda o nome; depois toca e repetir não reinicia', () => {
  const fake = fakeAudio();
  fake.api.playMusic('menu');
  fake.api.playSfx('click');
  assert.equal(fake.contexts.length, 0);
  assert.equal(fake.api.state().music, 'menu');
  fake.api.unlock();
  const count = fake.sources.length;
  assert.ok(count > 0);
  assert.equal(fake.timers.size, 1);
  fake.api.unlock();
  fake.api.playMusic('menu');
  assert.equal(fake.contexts.length, 1);
  assert.equal(fake.sources.length, count);
});

test('atraso do navegador não dispara as notas passadas em rajada', () => {
  const fake = fakeAudio();
  fake.api.unlock();
  fake.api.playMusic('beach');
  const before = fake.sources.length;
  fake.advance(30);
  const fresh = fake.sources.slice(before);
  assert.ok(fresh.every((s) => s.startAt >= 30 && s.startAt < 30 + LOOKAHEAD_S));
  assert.ok(fresh.length < MAX_VOICES);
});

test('trocar de música cancela as notas já agendadas', () => {
  const fake = fakeAudio();
  fake.api.unlock();
  fake.api.playMusic('menu');
  fake.advance(1);
  const old = [...fake.sources];
  fake.api.playMusic('abyss');
  assert.ok(old.every((s) => s.stopAt <= Math.max(s.startAt + 5, 1.1)));
  assert.ok(old.filter((s) => s.startAt > 1).every((s) => s.stopAt < 1.1));
  assert.ok(fake.sources.length > old.length);
  assert.equal(fake.timers.size, 1);
});

test('desligar a música para o agendador e religar retoma', () => {
  const fake = fakeAudio();
  fake.api.unlock();
  fake.api.playMusic('river');
  fake.api.setMusicEnabled(false);
  assert.equal(fake.timers.size, 0);
  assert.equal(fake.api.state().music, 'river');
  fake.api.setMusicEnabled(true);
  assert.equal(fake.timers.size, 1);
  fake.api.stopMusic();
  assert.equal(fake.timers.size, 0);
  assert.equal(fake.api.state().music, null);
});

test('efeitos respeitam a configuração e nomes desconhecidos', () => {
  const fake = fakeAudio();
  fake.api.unlock();
  fake.api.playSfx('nada');
  fake.api.playSfx('toString');
  assert.equal(fake.sources.length, 0);
  fake.api.setSfxEnabled(false);
  fake.api.playSfx('click');
  assert.equal(fake.sources.length, 0);
  assert.equal(fake.api.state().lastSfx, 'click');
  fake.api.setSfxEnabled(true);
  for (const name of SFX_NAMES) {
    const before = fake.sources.length;
    fake.advance(2);
    fake.api.playSfx(name);
    assert.ok(fake.sources.length > before, name);
  }
});

test('aba oculta pausa; tecla não retoma; ao voltar a música continua', () => {
  const fake = fakeAudio();
  fake.api.unlock();
  fake.api.playMusic('stairs');
  fake.advance(5);
  fake.api.suspend();
  const count = fake.sources.length;
  fake.api.unlock();
  fake.api.playSfx('click');
  fake.api.playMusic('stairs');
  assert.equal(fake.ctx.state, 'suspended');
  assert.equal(fake.timers.size, 0);
  assert.equal(fake.sources.length, count);
  fake.api.resume();
  assert.equal(fake.ctx.state, 'running');
  assert.equal(fake.timers.size, 1);
});
