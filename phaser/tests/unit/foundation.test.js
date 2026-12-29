import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PHYS } from '../../src/constants.js';
import { createRng } from '../../src/logic/rng.js';
import { airTime, canReach, jumpHeight, maxSkip, smoothDamp, waveOffset } from '../../src/logic/motion.js';
import { distinctEquations, distractor, evaluate, makeEquation } from '../../src/logic/equations.js';
import { defaultSave, isUnlocked, parseSave, recordResult, starsFor, totalStars } from '../../src/logic/save.js';

test('rng: mesma semente, mesma sequência; int inclusivo; shuffle não altera a origem', () => {
  const seq = (seed) => { const r = createRng(seed); return Array.from({ length: 20 }, () => r.next()); };
  assert.deepEqual(seq(7), seq(7));
  assert.notDeepEqual(seq(7), seq(8));
  const r = createRng(1);
  assert.deepEqual([...new Set(Array.from({ length: 200 }, () => r.int(2, 4)))].sort(), [2, 3, 4]);
  const list = [1, 2, 3, 4, 5];
  assert.deepEqual([...r.shuffle(list)].sort(), list);
  assert.deepEqual(list, [1, 2, 3, 4, 5]);
});

test('waveOffset vai à esquerda e volta a 0 sem deriva', () => {
  assert.equal(Math.abs(waveOffset(0, 4000, 24)), 0);
  assert.equal(waveOffset(2000, 4000, 24), -24);
  assert.ok(Math.abs(waveOffset(4000 * 1000, 4000, 24)) < 1e-9);
});

test('smoothDamp não ultrapassa o alvo e independe do fps', () => {
  const run = (fps, seconds, target = 500) => {
    let value = 0;
    let vel = 0;
    for (let i = 0; i < fps * seconds; i++) {
      ({ value, vel } = smoothDamp(value, target, vel, 0.25, 1 / fps));
      assert.ok(value <= target);
    }
    return value;
  };
  assert.ok(Math.abs(run(30, 0.5) - run(120, 0.5)) / run(120, 0.5) < 0.02);
  assert.ok(Math.abs(run(60, 3) - 500) < 0.5);
  assert.equal(smoothDamp(0, 10, 100000, 0.25, 0.1).value, 10);
  assert.deepEqual(smoothDamp(3, 10, 5, 0.25, 0), { value: 3, vel: 5 });
});

test('pulo: altura, tempo no ar e alcance', () => {
  assert.ok(Math.abs(jumpHeight(PHYS) - 112.67) < 0.01);
  assert.ok(Math.abs(airTime(PHYS) - 0.8667) < 0.001);
  assert.ok(Math.abs(maxSkip(PHYS) - 240.67) < 0.01);
  assert.ok(canReach(190, 0, PHYS));
  assert.ok(!canReach(270, 0, PHYS));
  assert.ok(!canReach(10, 120, PHYS));
});

test('evaluate respeita a precedência', () => {
  assert.equal(evaluate('3 + 4'), 7);
  assert.equal(evaluate('9 \u2212 2'), 7);
  assert.equal(evaluate('3 \u00d7 4'), 12);
  assert.equal(evaluate('2 + 3 + 4'), 9);
  assert.equal(evaluate('2 + 3 \u00d7 4'), 14);
});

test('contas: 1000 sementes por dificuldade', () => {
  const max = { 1: 10, 2: 20, 3: 50, 4: 40 };
  for (const difficulty of [1, 2, 3, 4]) {
    for (let seed = 0; seed < 1000; seed++) {
      const rng = createRng(seed);
      const result = rng.int(0, max[difficulty]);
      const eq = makeEquation(rng, result, difficulty);
      assert.equal(evaluate(eq.text), eq.result, eq.text);
      assert.equal(eq.result, result);
      // Nenhum parcial negativo, da esquerda para a direita.
      const parts = eq.text.split(' ');
      for (let i = 1; i <= parts.length; i += 2) assert.ok(evaluate(parts.slice(0, i).join(' ')) >= 0, eq.text);
      const d = distractor(rng, result, difficulty, [result + 1]);
      assert.ok(d >= 0 && d !== result && d !== result + 1 && Math.abs(d - result) <= 5);
    }
  }
});

test('contas distintas sempre completam a quantidade pedida', () => {
  for (const result of [0, 1, 2, 7, 45]) {
    for (const difficulty of [1, 2, 3, 4]) {
      const list = distinctEquations(createRng(result), result, difficulty, 6);
      assert.equal(new Set(list.map((e) => e.text)).size, 6);
      list.forEach((e) => assert.equal(evaluate(e.text), result, e.text));
    }
  }
  assert.ok(distractor(createRng(1), 3, 1, [0, 1, 2, 4, 5, 6, 7, 8]) > 8);
});

test('save: lixo vira padrão, campo a campo', () => {
  for (const text of [null, '', '{', '42', '"x"', 'null']) assert.deepEqual(parseSave(text), defaultSave());
  const s = parseSave(JSON.stringify({ introSeen: 'sim', stars: { beach: 9, abyss: 2 }, done: ['abyss', 'nada'], lastLevel: 'x', settings: { music: false, sfx: 1 } }));
  assert.equal(s.introSeen, false);
  assert.deepEqual(s.stars, { beach: 0, abyss: 2, river: 0, stairs: 0 });
  assert.deepEqual(s.done, ['abyss']);
  assert.equal(s.lastLevel, 'beach');
  assert.deepEqual(s.settings, { music: false, sfx: true });
});

test('save: estrelas, melhor resultado e desbloqueio', () => {
  assert.deepEqual([0, 1, 2, 4, 5, 20].map(starsFor), [3, 3, 2, 2, 1, 1]);
  let s = defaultSave();
  assert.ok(isUnlocked(s, 'beach') && !isUnlocked(s, 'abyss') && !isUnlocked(s, 'nada'));
  s = recordResult(s, 'beach', 0);
  s = recordResult(s, 'beach', 9);
  assert.equal(s.stars.beach, 3);
  assert.deepEqual(s.done, ['beach']);
  assert.ok(isUnlocked(s, 'abyss') && !isUnlocked(s, 'river'));
  assert.equal(totalStars(s), 3);
});

test('store: funciona em memória quando o localStorage lança erro', async () => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('bloqueado'); } });
  const { store } = await import('../../src/core/store.js');
  store.update((s) => ({ ...recordResult(s, 'beach', 0), settings: { music: false, sfx: true } }));
  assert.deepEqual(store.get().done, ['beach']);
  store.get().done.push('river');
  assert.deepEqual(store.get().done, ['beach']);
  const reset = store.reset();
  assert.deepEqual(reset.done, []);
  assert.equal(reset.settings.music, false);
  delete globalThis.localStorage;
});

test('áudio: todos os métodos funcionam antes de unlock', async () => {
  const { audio } = await import('../../src/audio/audio.js');
  for (const name of ['playSfx', 'playMusic', 'stopMusic', 'setMusicEnabled', 'setSfxEnabled', 'suspend', 'resume', 'unlock']) {
    assert.doesNotThrow(() => audio[name]('desconhecido'));
  }
  assert.deepEqual(Object.keys(audio.state()).sort(), ['lastSfx', 'music', 'musicEnabled', 'sfxEnabled', 'unlocked']);
});

test('servidor: MIME correto e nada fora de phaser/', async (t) => {
  const port = 4600 + (process.pid % 300);
  const server = spawn(process.execPath, [fileURLToPath(new URL('../../scripts/serve.mjs', import.meta.url))], { env: { ...process.env, PORT: String(port) } });
  t.after(() => server.kill());
  await new Promise((done, fail) => { server.stdout.once('data', done); server.once('exit', fail); });
  const { request } = await import('node:http');
  const get = (path) => new Promise((done, fail) => {
    request({ host: '127.0.0.1', port, path }, (res) => { res.resume(); done(res); }).on('error', fail).end();
  });
  assert.match((await get('/src/main.js')).headers['content-type'], /^text\/javascript/);
  assert.equal((await get('/')).statusCode, 200);
  for (const path of ['/../README.md', '/%2e%2e/README.md', '/..%5cREADME.md']) assert.notEqual((await get(path)).statusCode, 200, path);
});

/** createInput com uma cena falsa: relógio e tecla de pulo controlados pelo teste. */
async function fakeInput() {
  globalThis.Phaser ??= {
    Scenes: { Events: { PAUSE: 'pause', RESUME: 'resume', SHUTDOWN: 'shutdown' } },
    Core: { Events: { BLUR: 'blur' } }
  };
  const { createInput } = await import('../../src/core/input.js');
  const on = () => {};
  let keydown;
  const scene = {
    time: { now: 1000 },
    input: { keyboard: { addKeys: () => ({}), on: (name, fn) => { keydown = fn; } } },
    events: { on, once: on, off: on },
    game: { events: { on, off: on } }
  };
  const input = createInput(scene);
  return { input, scene, press: () => keydown({ keyCode: 32, repeat: false }) };
}

test('pulo pedido sobrevive a um quadro mais longo que o buffer', async () => {
  const { input, scene, press } = await fakeInput();
  press();
  scene.time.now += 400; // quadro muito lento entre o evento e o primeiro tick
  assert.equal(input.consumeJump(), true);
  assert.equal(input.consumeJump(), false);
});

test('pulo apertado cedo no ar expira depois do primeiro tick e do buffer', async () => {
  const { input, scene, press } = await fakeInput();
  press();
  scene.time.now += 16;
  input.endTick(); // no ar: o jogador não consome
  scene.time.now += PHYS.BUFFER_MS;
  input.endTick();
  assert.equal(input.consumeJump(), false);
});

test('dentro do buffer o pulo vale em um tick seguinte; travar descarta', async () => {
  const { input, scene, press } = await fakeInput();
  press();
  scene.time.now += 50;
  input.endTick();
  scene.time.now += 50;
  assert.equal(input.consumeJump(), true);
  press();
  input.lock(true);
  input.lock(false);
  assert.equal(input.consumeJump(), false);
});
