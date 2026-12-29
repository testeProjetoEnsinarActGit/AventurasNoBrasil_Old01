> **Decidido sem consulta.** Este documento é o CONTRATO entre os agentes. Não mude assinatura, chave ou tamanho sem registrar no relatório do grupo.
> Todos leem §1 a §11. Cada grupo lê também a própria seção (§12 a §18). Caminhos são relativos a `phaser/`.

## Context

O repositório tem um projeto Unity 5.1.1f1 com três scripts (`Assets/Script/player.cs`, `cenario.cs`, `ondas.cs`) e documentos de design em `Gerencimento/`. O clone nasce em `phaser/`, sem tocar no Unity. Motivação em proposal.md, comportamento em `specs/`, telas em ux-design.md.

## Goals / Non-Goals

**Goals:** jogo completo e bonito, leve, offline, testável e implementável por agentes em paralelo.

**Non-Goals:** TypeScript, bundler, Docker, assets externos, fidelidade aos valores serializados das cenas Unity.

## Decisions

### §1. Decisões principais

| Decisão | Por quê | Alternativa rejeitada |
|---|---|---|
| Phaser 4.3.0 UMD em `vendor/`, carregado por `<script>` clássico | Um arquivo, offline, sem import map | `phaser.esm.min.js`: funciona, mas acopla todo módulo ao caminho do vendor |
| Render em 1708x960 com câmera em zoom 2 e coordenadas lógicas 854x480 | Nitidez em telas grandes | Canvas 854x480 ampliado por CSS: borrado |
| Texturas com `source.resolution = 2` | O sprite mede o tamanho lógico com `scale` 1 | `setScale(0.5)` em cada sprite: quebra tweens |
| Lógica pura em `src/logic/`, sem Phaser | Testes com `node --test` | Testar tudo por navegador: lento |
| Fundação entrega stubs de todas as cenas e placeholders de toda textura | O jogo sempre abre, e os grupos não esperam uns pelos outros | Cada grupo registrar a própria cena: conflito em `main.js` |
| WebAudio próprio, com `audio: { noAudio: true }` no Phaser | Som sintetizado, sem arquivo | Gerar WAV em memória para o Sound Manager |
| Servidor Node sem dependência em `scripts/serve.mjs` | Tipo MIME garantido, porta configurável | Só `python -m http.server`: no Windows o MIME de `.js` depende do registro |

### §2. Fatos do Phaser 4.3.0

Fonte: pacote npm `phaser-4.3.0.tgz` (integrity conferida), pasta `skills/`, `changelog/v4/` e `src/`. Itens com **[spike]** foram executados em Chromium com WebGL e com Canvas.

**Uso como global [spike].** O UMD cria `window.Phaser`. Só `src/phaser.js` lê o global. Os outros módulos fazem `import { Phaser } from '<rel>/phaser.js'`.

**Mudou do 3 para o 4 (skill `v3-to-v4-migration`):**

- `setTintFill(cor)` só registra erro e retorna `undefined`. Use `setTint(cor).setTintMode(Phaser.TintModes.FILL)`. Tint não tem efeito em Canvas: nunca indique certo ou errado só com tint.
- `preFX`, `postFX`, `setPipeline`, `BitmapMask` e `Mesh` não existem. `setMask` não funciona em WebGL. **Não use filtros, máscaras nem luzes neste jogo.**
- `Phaser.Geom.Point` não existe: use `Phaser.Math.Vector2`. `Phaser.Math.PI2` não existe. `Phaser.Math.TAU` agora vale 2π.
- `group.children` é um `Set` nativo. Use `group.getChildren()`.
- `textures.generate()` não existe. `roundPixels` tem padrão `false`. O tamanho padrão do jogo é 1024x768.
- `fillGradientStyle` não é gravado por `generateTexture`. Use `fillLinearGradient(x0,y0,x1,y1,stops)` e `fillRadialGradient(x,y,r0,r1,stops)`, com paradas `cor` ou `{color,alpha,offset}`.
- Junções de traço são pontudas. Use `lineJoin: 'round'` (o `bakeSheet` já usa).

**Armadilhas que valem neste jogo:**

- `this.scale.width` vale 1708. **Use sempre `W` e `H` de `constants.js`.**
- Câmera com origem 0: `setBounds`, `startFollow`, `centerOn` e `pan` assumem origem 0.5 e ficam errados (`clampX` em `BaseCamera.js`, `startFollow` em `Camera.js`). **Proibidos.** Use `followX` (§6).
- `scene.start(key)` sem dados reusa os dados anteriores **[spike]**. Use `this.go(key, data)`, que sempre envia objeto.
- O construtor da cena roda uma vez. Inicie o estado em `init(data)`.
- Ouvintes em `this.events` sobrevivem ao restart. Use `this.onShutdown(fn)`.
- `Phaser.Input.Keyboard.JustDown` perde toque rápido, porque `onUp` zera a marca **[spike: 4 de 4 toques instantâneos perdidos]**. Use evento `keydown` ou `createInput` (§6).
- `generateTexture` desenha por cima de uma chave existente. O `bakeSheet` ignora chave existente.
- `Graphics` não tem `quadraticCurveTo` nem `bezierCurveTo` **[spike]**. Use `new Phaser.Curves.Spline(pontos).getPoints(n)` com `fillPoints`, ou `smoothBlob` (§7).
- Texto tem origem (0,0). `align` só afeta várias linhas. Mudar texto a cada frame é caro: mude só quando o valor muda.
- Corpo estático não segue o objeto: chame `refreshBody()`. Mover corpo dinâmico por `x` teleporta.
- `touching.down` também liga em overlap. Para chão use `body.blocked.down`.
- Collider não some com o objeto destruído.
- `setCollideWorldBounds` usa 1708x960 por padrão. Chame `physics.world.setBounds` em toda fase com física.
- Tweens ignoram `time.timeScale`. Para tempo curto em teste use `dur(ms)` (§5).
- Dois tweens na mesma propriedade brigam: chame `tweens.killTweensOf(alvo)` antes.
- Alpha 0 não recebe input. Para área invisível use `Zone`.
- Container precisa de `setSize` antes de `setInteractive` **[spike]**.
- `pointer.x` está em pixels de render. Use `pointer.worldX/worldY`. Os valores de `drag` já vêm em unidades lógicas **[spike]**.
- `tilePositionX` e `tilePositionY` do TileSprite estão em unidades lógicas nos dois renderers **[spike]**.
- Objeto com `setScrollFactor(0)` funciona como HUD, com input correto, na câmera de origem 0 **[spike]**.
- `Phaser.AUTO` cai para Canvas quando o WebGL falha. Em Canvas a escala de textura é 1 (§7).

### §3. Árvore e responsáveis

`Gn` é o grupo de tasks.md. Um arquivo `G1→Gn` nasce como stub na fundação e depois pertence somente a `Gn`.

```text
phaser/
├── index.html                     G1
├── package.json, package-lock.json, .gitignore, playwright.config.js   G1
├── vendor/phaser.min.js, vendor/LICENSE-phaser.md                      G1
├── scripts/serve.mjs              G1
├── src/
│   ├── phaser.js, main.js, constants.js                G1
│   ├── logic/                     (sem Phaser, sem DOM)
│   │   ├── rng.js, motion.js, equations.js, save.js    G1
│   │   ├── woodcutters.js         G5
│   │   ├── abyss.js               G6
│   │   ├── river.js               G7
│   │   └── stairs.js              G8
│   ├── core/
│   │   ├── flags.js, store.js, test-hook.js            G1
│   │   ├── base-scene.js, level-scene.js, input.js     G1
│   ├── ui/widgets.js, ui/hud.js, ui/dialog.js, ui/touch.js, ui/focus.js  G1
│   ├── entities/player.js         G1
│   ├── art/
│   │   ├── bake.js, manifest.js, index.js              G1
│   │   ├── characters.js, creatures.js                 G1→G2
│   │   └── scenery.js, props.js, icons.js              G1→G3
│   ├── audio/audio.js             G1→G9
│   ├── audio/synth.js, audio/songs.js                  G9
│   ├── data/slides.js             G1→G4
│   └── scenes/
│       ├── boot.js                G1
│       ├── menu.js, story.js, world-map.js, settings.js, help.js, pause.js, victory.js  G1→G4
│       ├── beach.js, woodcutters.js                    G1→G5
│       ├── abyss.js               G1→G6
│       ├── river.js               G1→G7
│       └── stairs.js              G1→G8
└── tests/
    ├── unit/foundation.test.js    G1
    ├── unit/{woodcutters,abyss,river,stairs,audio}.test.js   G5,G6,G7,G8,G9
    ├── integration/modules.test.js   G1
    ├── integration/campaign.test.js  GT
    └── e2e/helpers.js, e2e/smoke.spec.js   G1
        e2e/{art-characters,art-scenery,shell,beach,abyss,river,stairs}.spec.js   G2 a G8
        e2e/journey.spec.js, e2e/offline.spec.js   GT
```

Após as ondas 1 a 3, o grupo G10 pode tocar qualquer arquivo de `src/`.

### §4. Constantes, paleta e física (`src/constants.js`)

```js
export const W = 854, H = 480, RENDER_SCALE = 2;
export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
export const LEVELS = ['beach', 'abyss', 'river', 'stairs'];
export const LEVEL_SCENE = { beach: 'Beach', abyss: 'Abyss', river: 'River', stairs: 'Stairs' };
export const LEVEL_NAME = { beach: 'Praia da Chegada', abyss: 'Abismo do Saci', river: 'Rio da Iara', stairs: 'Escadaria do Boitatá' };
export const PHYS = { SPEED: 220, ACCEL: 1800, GRAVITY: 1200, JUMP: 520, JUMP_CUT: 0.5, MAX_FALL: 700, COYOTE_MS: 100, BUFFER_MS: 120, BODY_W: 28, BODY_H: 66 };
export const DEPTH = { SKY: 0, FAR: 10, MID: 20, NEAR: 30, GROUND: 40, PROP: 50, ACTOR: 60, PLAYER: 70, FX: 80, FRONT: 90, HUD: 200, TOUCH: 210, DIALOG: 300, OVERLAY: 400 };
export const C = {
  ink: 0x2b1d3a, paper: 0xfff4d6, white: 0xffffff,
  sky: 0x6fd3f2, skyLight: 0xd9f6ff, sea: 0x1fa3c4, seaDark: 0x0f6f94, foam: 0xf2ffff,
  sand: 0xf7d794, sandDark: 0xe0b060, leaf: 0x3fae5a, leafDark: 0x1f7a4a, leafLight: 0x9bdc5a,
  wood: 0x9a5b34, woodDark: 0x6b3b24, stone: 0x8b86a3, stoneDark: 0x5c5675,
  gold: 0xffc933, goldDark: 0xd98e04, coral: 0xff6b5e, berry: 0xc9306b, violet: 0x6a4bbc,
  night: 0x1b1b4b, dusk: 0xff9e6d, ok: 0x2fb36a, bad: 0xe0503f
};
export const css = (n) => '#' + n.toString(16).padStart(6, '0');
```

- `SPEED` equivale às 20 unidades/s de `player.cs`, com 11 px por unidade.
- Altura do pulo: 520²/2400 = 112,7 px. Tempo no ar: 0,867 s. Alcance no plano: 190,7 px.
- Luz vem do alto à esquerda. Contorno `ink` de 3 px nos personagens e objetos. Fundos não têm contorno.

### §5. Núcleo (G1)

**`src/phaser.js`**: `export const Phaser = globalThis.Phaser;`

**`src/core/flags.js`** (lê a URL uma vez):

```js
export const flags; // { test:boolean, fast:boolean, mute:boolean, seed:number|null }  ?test=1&fast=1&mute=1&seed=7
export function dur(ms); // fast ? Math.max(1, ms*0.1) : ms   — use em TODO tween, delay e fade que não seja física
export function nextSeed(); // seed da URL quando existe; senão Date.now() >>> 0
```

**`src/logic/rng.js`**: `createRng(seed:number) -> { next():number, int(min,max):number /*inclusivo*/, pick(arr), shuffle(arr) /*nova lista*/ }` (mulberry32).

**`src/logic/motion.js`**:

```js
export function smoothDamp(current, target, vel, smoothTime, dtSec); // -> { value, vel }  fórmula do Mathf.SmoothDamp, sem ultrapassar o alvo
export function waveOffset(tMs, periodMs, amplitude); // -> -amplitude*(1-cos(2πt/T))/2 ; vai à esquerda, volta a 0, sem deriva
export function jumpHeight(phys); export function airTime(phys);
export function canReach(gapPx, dyUpPx, phys); // gap entre bordas; dyUp>0 = destino mais alto. Usa BODY_W e descida na altura do destino
export function maxSkip(phys); // alcance máximo entre bordas no plano, com coyote: SPEED*(airTime+COYOTE)+BODY_W
```

**`src/logic/equations.js`**:

```js
/** @typedef {{text:string, result:number}} Equation */
export function evaluate(text); // avalia "3 + 4", "9 − 2", "3 × 4", "2 + 3 + 4"; × antes de + e −. Sem eval()
export function makeEquation(rng, result, difficulty); // -> Equation com esse resultado exato
export function distinctEquations(rng, result, difficulty, n); // -> Equation[] com textos diferentes
export function distractor(rng, result, difficulty, avoid /*number[]*/); // -> número >=0, a 1..5 de distância, fora de avoid
```

Dificuldade: 1 = `+` até 10. 2 = `+` e `−` até 20. 3 = `+` e `−` até 50 ou `×` até 5×5. 4 = três termos ou `×` até 9×9. Sinais tipográficos `−` (U+2212) e `×`. Nenhum operando ou resultado parcial é negativo. Se o resultado pedido não cabe na dificuldade, use soma.

**`src/logic/save.js`**:

```js
/** @typedef {{version:1, introSeen:boolean, stars:{beach:number,abyss:number,river:number,stairs:number}, done:string[], lastLevel:string, settings:{music:boolean,sfx:boolean}}} Save */
export function defaultSave(); // stars 0, done [], lastLevel 'beach', música e sons ligados
export function parseSave(text /*string|null*/); // valida campo a campo; lixo -> valor padrão
export function starsFor(errors); // 0-1 -> 3 ; 2-4 -> 2 ; 5+ -> 1
export function recordResult(save, levelId, errors); // novo Save; mantém o melhor; inclui em done
export function isUnlocked(save, levelId); // primeira fase ou anterior em done
export function totalStars(save); // 0..12
```

**`src/core/store.js`**: chave `aventuras-no-brasil/save/v1`.
`store.get():Save`, `store.update(fn: (Save)=>Save):Save`, `store.reset():Save` (preserva `settings`). Todo acesso a localStorage fica em `try/catch`, com cópia em memória.

### §6. Cenas base, entrada e jogador (G1)

**Config do jogo (`main.js`), validada no spike:**

```js
new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: W*RENDER_SCALE, height: H*RENDER_SCALE,
  backgroundColor: css(C.night), banner: false, audio: { noAudio: true },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 3 },
  physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
  render: { antialias: true },
  scene: [Boot, Menu, Story, WorldMap, Beach, Woodcutters, Abyss, River, Stairs, Victory, Help, Pause, Settings]
});
```

A ordem do array é a ordem de desenho: overlays por último.

**Carga tolerante:** `main.js` carrega cada cena com `import()` dinâmico em `try/catch`, antes de criar o jogo. `art/index.js` faz o mesmo com cada módulo de arte. Se um módulo falha, entra uma cena genérica com a mesma chave (ou o placeholder da textura), e `{module, message}` vai para `state().loadFailures`. Assim um arquivo em edição não derruba o jogo dos outros agentes. Módulos `G1` usam import estático. Todo arquivo de `scenes/` usa `export default class`. Módulos de arte exportam a função `bake…` pelo nome.
 `main.js` também liga `audio` ao primeiro `pointerdown`/`keydown` da janela.

**`BaseScene extends Phaser.Scene`** (`core/base-scene.js`):

```js
constructor(key)
setupCamera()              // origem 0, zoom 2, fadeIn(dur(250)). Chame no início de create()
followX(targetX, worldW, dtSec) // porte de cenario.cs: scrollX = clamp(smoothDamp(scrollX, targetX - W*0.4, vel, 0.25), 0, worldW - W)
go(key, data = {})         // fadeOut, para as outras cenas ativas ou pausadas e inicia key. Ignora chamada repetida
openOverlay(key, data = {}) // pause() desta cena + launch(key, {...data, from: esta chave}) + bringToTop
closeOverlay(result)       // no overlay: resume(from, result) + stop()
onShutdown(fn)             // roda uma vez no SHUTDOWN
target(name, obj)          // registra alvo tocável para o teste; remove quando obj é destruído
targetRects()              // -> { [name]: {x,y,w,h,enabled} } em coordenadas lógicas de TELA (desconta scroll)
getTestState()             // sobrescreva: objeto JSON simples
```

**`LevelScene extends BaseScene`** (`core/level-scene.js`):

```js
constructor(key, levelId)
initLevel(data)            // chame em init: bulbs=3, errors=0, rng=createRng(data.seed ?? nextSeed()), finished=false
createHud(title)           // hud (§8) + botão e teclas P/Esc que abrem Pause {from, levelKey, levelId}
addError(hint /*string|undefined*/) // errors++, bulbs--, sfx 'wrong', atualiza hud; com 0 lâmpadas chama onBulbsEmpty(hint)
gainBulb()                 // até 3
onBulbsEmpty(hint)         // padrão: diálogo de incentivo com a dica, depois bulbs=3 e resetToCheckpoint()
resetToCheckpoint()        // sobrescreva
complete()                 // uma vez: grava, música 'victory' curta, estrelas na tela, go('Story', {id: STORY_AFTER[levelId]})
getTestState()             // { levelId, bulbs, errors, finished, ...this.levelState() }
levelState()               // sobrescreva conforme a seção da fase
```

`skipIntro: true` significa: sem diálogo inicial e jogador destravado desde o primeiro frame. Vale para as quatro fases.

**Chaves de cena e dados:**

| Cena | `data` | Saída |
|---|---|---|
| `Boot` | — | `Menu` |
| `Menu` | — | `Story{id:'intro'}` ou `WorldMap`; overlays `Help`, `Settings` |
| `Story` | `{id}` | `WorldMap`, ou `Victory` quando `id==='ending'`. `intro` marca `introSeen` |
| `WorldMap` | — | cena da fase |
| `Beach`, `Abyss`, `River`, `Stairs` | `{seed?, skipIntro?}` | `Story` |
| `Woodcutters` | `{from:'Beach', seed}` (overlay) | `closeOverlay({woodcutters:{hits, errors}})` |
| `Pause` | `{from, levelKey, levelId}` (overlay) | `closeOverlay()`, `go(levelKey,{skipIntro:true})` ou `go('WorldMap')` |
| `Settings`, `Help` | `{from}` (overlay) | `closeOverlay()` |
| `Victory` | — | `WorldMap` ou `Menu` |

`STORY_AFTER = { beach:'afterBeach', abyss:'afterAbyss', river:'afterRiver', stairs:'ending' }`.
A Praia escuta `Phaser.Scenes.Events.RESUME` e só age quando `data?.woodcutters` existe, porque `Pause` também retoma a cena.

**`core/input.js`**: `createInput(scene) -> { left:boolean, right:boolean, jumpHeld:boolean, consumeJump():boolean, setVirtual(name,down), lock(bool) }`.
O pulo entra por evento `keydown` (espaço, seta para cima, W) ou toque e fica válido por `BUFFER_MS`. `ui/touch.js` alimenta `setVirtual('left'|'right'|'jump', down)`.

**`entities/player.js`**: `createPlayer(scene, x, y, input) -> Phaser.Physics.Arcade.Sprite` com extras:
`player.tick(delta)`, `player.setLocked(bool)`, `player.say(text, ms=1800)`, `player.celebrate()`, `player.oops()`, `player.grounded`.
Textura `cirilo`, origem (0.5, 1): **`x,y` é o ponto dos pés**. Corpo 28x66 com offset (18,12). Gravidade `PHYS.GRAVITY` no corpo. Inclui coyote, buffer, corte do pulo, poeira ao pousar e animações.

### §7. Arte (`src/art/`)

**`bake.js` (testado no spike):**

```js
export const texScale = (scene) => scene.game.renderer.type === Phaser.WEBGL ? RENDER_SCALE : 1;
export function bakeSheet(scene, key, w, h, frames, draw /*(g, i)=>void*/) {
  if (scene.textures.exists(key)) return;
  const S = texScale(scene);
  const g = scene.make.graphics({ lineJoin: 'round' }, false); g.setScale(S);
  for (let i = 0; i < frames; i++) { g.save(); g.translateCanvas(i * w, 0); draw(g, i); g.restore(); }
  g.generateTexture(key, w * frames * S, h * S); g.destroy();
  const t = scene.textures.get(key); t.source[0].resolution = S;
  if (frames === 1) logical(t.get('__BASE'), w, h);
  else for (let i = 0; i < frames; i++) logical(t.add(i, 0, i * w * S, 0, w * S, h * S), w, h);
}
function logical(f, w, h) { // tamanho lógico; o corte continua em pixels de textura
  f.width = w; f.height = h; f.halfWidth = Math.floor(w / 2); f.halfHeight = Math.floor(h / 2);
  f.centerX = Math.floor(w / 2); f.centerY = Math.floor(h / 2);
  f.data.sourceSize.w = w; f.data.sourceSize.h = h;
}
export function smoothBlob(g, points /*[[x,y],...]*/, { fill, stroke, width = 3, closed = true }); // Spline -> fillPoints/strokePoints
export function outlined(g, fill, drawFn, width = 3); // traço ink e preenchimento da mesma forma
```

- Coordenadas do `draw` vão de (0,0) a (w,h) do quadro. Não há recorte: deixe 2 px livres nas bordas para não vazar no quadro vizinho.
- Em `draw`, use `g.save/translateCanvas/rotateCanvas/scaleCanvas/restore`. Nunca use `g.x` nem `g.setPosition`.

**`manifest.js`**: `export const TEXTURES = { key: [w, h, frames] }` e `export const ANIMS = [{key, tex, frames, rate, repeat}]`, iguais às tabelas abaixo.

**`index.js`**: `loadArt():Promise` importa os módulos (carga tolerante, §6). `bakeAll(scene)` chama `bakeCharacters`, `bakeCreatures`, `bakeScenery`, `bakeProps`, `bakeIcons` (cada uma recebe `scene`). Depois cria um placeholder com o nome da chave para cada textura ausente, preenche `missing: string[]` e cria as animações. O `Boot` executa um módulo por frame, para mostrar progresso.

**Personagens** (`characters.js` = cirilo, taina, woodcutter, portraits; `creatures.js` = resto). Todos olham para a direita, com pés a 2 px da base.

| Chave | w×h | Quadros | Conteúdo |
|---|---|---|---|
| `cirilo` | 64×80 | 12 | 0-1 parado, 2-7 corrida, 8 subida, 9 queda, 10 festa, 11 susto. Casaca bordô com dourado, mangas cheias, chapéu com pena, rosto grande e simpático |
| `taina` | 64×84 | 6 | 0-1 parada, 2-3 fala, 4-5 festa. Jovem navegadora com remo, bolsa de mapas e colar de sementes. Roupa simples e digna, sem cocar genérico |
| `woodcutter` | 72×80 | 4 | 0 parado com machado no ombro, 1 pensando, 2 com muda plantada, 3 confuso |
| `portrait-cirilo`, `-curupira`, `-saci`, `-iara`, `-boitata`, `-taina` | 96×96 | 2 | rosto em medalhão: boca fechada e aberta |
| `curupira` | 72×84 | 6 | 0-1 parado, 2-3 fala, 4-5 festa. Cabelo de fogo, pés virados para trás |
| `saci` | 64×84 | 6 | 0-1 parado, 2-3 pulo, 4-5 risada. Gorro vermelho, uma perna, sorriso. **Sem cachimbo** |
| `iara` | 96×96 | 4 | 0-1 parada na água, 2-3 aceno. Cauda verde, busto coberto por folhas |
| `boto` | 72×48 | 4 | salto do boto cor-de-rosa |
| `mula` | 104×88 | 4 | trote, chama alegre no lugar da cabeça |
| `boitata` | 256×120 | 4 | cobra de fogo ondulante, olhos de farol, expressão sábia |
| `crab` | 40×28 | 4 | 0-1 anda, 2-3 acena com as pinças |
| `bird` | 36×28 | 4 | bate asas |
| `whirlwind` | 72×96 | 4 | redemoinho com folhas |

**Cenário** (`scenery.js`). As camadas de 854 de largura repetem na horizontal, e o lado esquerdo casa com o direito.

| Chave | w×h | Uso |
|---|---|---|
| `sky-day`, `sky-dusk`, `sky-night` | 854×480 | céu com gradiente, sol, astros |
| `clouds` | 854×140 | fundo transparente |
| `hills` | 854×160 | morros da praia |
| `sea-far` | 854×120 | mar com brilho |
| `wave` | 214×40 | crista de onda, repete |
| `palms` | 854×260 | palmeiras distantes |
| `sand` | 128×96 | piso da praia, repete |
| `mountains` | 854×220 | chapadas do abismo |
| `jungle` | 854×260 | mata fechada, camada média |
| `mist` | 854×120 | névoa transparente |
| `riverbank` | 854×480 | tela da fase do rio, vista de cima, centro calmo |
| `city` | 854×300 | Cidade do Ouro com pirâmides e casas brilhantes |
| `temple` | 854×480 | parede do templo à noite, centro calmo |
| `map-bg` | 854×480 | mapa desenhado em papel: praia (150,330), abismo (330,200), rio (520,300), escadaria (690,170), cidade (780,110) |
| `deck` | 854×480 | convés da caravela, para menu e introdução |

**Objetos** (`props.js`):

| Chave | w×h | Quadros | Uso |
|---|---|---|---|
| `ship` | 260×220 | 1 | caravela |
| `palm` | 130×190 | 1 | palmeira próxima |
| `bush` | 90×50 | 1 | arbusto |
| `crate` | 48×48 | 1 | caixote sólido |
| `log` | 110×26 | 1 | tronco, plataforma de um lado |
| `sign` | 64×64 | 1 | placa com seta |
| `basket` | 56×48 | 1 | cesto de caranguejos |
| `splat` | 26×18 | 1 | sujeira |
| `drop` | 8×12 | 1 | cocô caindo |
| `island` | 160×120 | 1 | ilha de pedra com grama, topo em y=0 |
| `option` | 70×34 | 1 | plataforma de pedra com placa lisa para número |
| `sapling` | 36×40 | 1 | muda |
| `water` | 52×52 | 2 | célula de água |
| `rock` | 52×52 | 1 | pedra no rio |
| `lily` | 52×52 | 1 | vitória-régia, decoração |
| `flower` | 40×40 | 1 | flor a recolher |
| `ring` | 52×52 | 1 | alvo |
| `canoe` | 48×48 | 1 | canoa vista de cima, proa para a **direita** |
| `block` | 40×40 | 8 | bloco de encaixe em 8 cores com relevo |
| `gate` | 150×190 | 2 | portão fechado e aberto |
| `map-node` | 56×56 | 3 | bloqueado, aberto, concluído |
| `p-dot`, `p-star`, `p-leaf`, `p-confetti` | 16×16 | 1 | partículas brancas ou coloridas |

**Ícones** (`icons.js`), 40×40, 1 quadro, desenho branco com contorno `ink`: `icon-play`, `icon-pause`, `icon-home`, `icon-gear`, `icon-help`, `icon-music`, `icon-sound`, `icon-back`, `icon-retry`, `icon-left`, `icon-right`, `icon-jump`, `icon-star`, `icon-star-off`, `icon-bulb`, `icon-bulb-off`, `icon-crab`, `icon-lock`, `icon-check`, `icon-cross`, `icon-forward`, `icon-turnl`, `icon-turnr`, `icon-x3`, `icon-rotate`, `icon-hint`, `icon-trash`. Estrela, lâmpada e caranguejo são coloridos.

**Animações** (`chave`, quadros, fps; `repeat -1` salvo aviso):
`cirilo-idle` 0-1 3 · `cirilo-run` 2-7 12 · `cirilo-jump` 8 1 · `cirilo-fall` 9 1 · `cirilo-cheer` 0,10 4 · `cirilo-oops` 11 1 ·
`taina|curupira|saci-idle` 0-1 3 · `taina|curupira-talk` 2-3 6 · `saci-hop` 2-3 6 · `taina|curupira|saci-cheer` 4-5 6 ·
`iara-idle` 0-1 3 · `iara-wave` 2-3 5 · `boto-swim` 0-3 6 · `mula-trot` 0-3 8 · `boitata-idle` 0-3 6 · `crab-walk` 0-1 6 · `crab-wave` 2-3 6 · `bird-fly` 0-3 9 · `whirlwind-spin` 0-3 12 · `water-flow` 0-1 2.

### §8. UI (`src/ui/`, G1)

```js
// widgets.js — textos sempre com resolution RENDER_SCALE e FONT
text(scene, x, y, str, { size=22, color=C.ink, bold=true, origin=[0.5,0.5], stroke, strokeW, wrap, align='center' }={}) // -> Text
panel(scene, x, y, w, h, { fill=C.paper, stroke=C.ink, radius=18, alpha=1 }={}) // -> Graphics; x,y = canto superior esquerdo
button(scene, { x, y, w=200, h=60, label, icon, color=C.gold, size=26, name, onTap }) // x,y = centro
  // -> Container + setEnabled(b), setLabel(s), setColor(c). name registra target(). Dispara no pointerup sobre o botão, com sfx 'click'
toast(scene, msg, { color=C.ink, ms=1600, y=90 }={})
burst(scene, x, y, tex='p-star', n=14) // partículas, some sozinho
// hud.js
createHud(scene, { title, bulbs, onPause }) // -> { setBulbs(n), setTitle(s) } ; target 'hud.pause' em (822,32); lâmpadas em x=32,68,104 y=32
// dialog.js
showDialog(scene, lines /*{who:'cirilo'|'curupira'|'saci'|'iara'|'boitata'|'taina', text}[]*/, onDone)
  // -> { close() } ; retrato à esquerda, letras aparecem aos poucos; toque, espaço ou Enter completa e avança; target 'dialog.next'; scene.dialogOpen=true enquanto aberto
// touch.js
createTouchControls(scene, input) // só com toque (ou ?test=1): esquerda (52,428), direita (132,428), pulo (802,424), raio 36; targets 'touch.left|right|jump'
// focus.js
createFocus(scene, items /*{obj, activate()}[]*/) // -> { setItems(items), index } ; setas ou WASD mudam para o mais próximo na direção, Enter ou espaço ativa, Tab segue a ordem. Anel visível só após uso do teclado
```

Todos ficam com `setScrollFactor(0)` e profundidade de `DEPTH`. Overlays e telas de menu usam `createFocus`.

### §9. Áudio (`src/audio/audio.js`)

```js
export const audio = {
  unlock(),                 // cria ou retoma o AudioContext; chamada repetida é segura
  playSfx(name), playMusic(name), stopMusic(), // nome desconhecido não gera erro; a mesma música não reinicia
  setMusicEnabled(b), setSfxEnabled(b), suspend(), resume(),
  state()                   // { unlocked, music:string|null, musicEnabled, sfxEnabled, lastSfx:string|null }
};
```

- Efeitos: `click jump land collect correct wrong splat fall whoosh star win step place rotate talk unlock`.
- Músicas: `menu beach abyss river stairs victory`.
- Antes do `unlock`, `playMusic` só guarda o nome. `?mute=1` mantém ganho 0. Sem WebAudio, tudo vira operação vazia.
- `main.js` liga `suspend/resume` a `Phaser.Core.Events.HIDDEN/VISIBLE`. O stub da fundação guarda o estado sem tocar som.

### §10. Gancho de teste (`window.__game`)

```js
window.__game = {
  version: '1.0.0', game,
  state(), // { ready, scenes:string[] /*ativas, de baixo para cima*/, paused:string[], top:string, view:object /*getTestState() da cena do topo*/,
           //   targets:{...} /*da cena do topo*/, save, audio, missingTextures:string[], loadFailures:{module,message}[], errors:string[] /*window.onerror e unhandledrejection*/ }
  toPage(x, y), // lógico de tela -> {x,y} em pixels CSS da página
  // somente com ?test=1:
  goto(key, data), setSave(patch), teleport(x, y) /*pés do jogador da fase ativa*/
};
```

`tests/e2e/helpers.js` (G1):

```js
open(page, { fast=true, seed=7, save, query='' }={}) // abre, espera ready, aplica save, falha em pageerror
state(page); waitTop(page, sceneKey); tap(page, targetName); // tap espera o alvo existir e estar enabled
dragTo(page, targetName, x, y); hold(page, key, ms); skipDialogs(page); expectClean(page) // errors vazio
```

- `keyboard.press(key, { delay: 60 })` serve para menus e puzzles. **Para pular use `hold(page, 'Space', 450)`**: soltar cedo aciona `JUMP_CUT` e o pulo fica baixo.
- Não use espera fixa quando existir condição.
- O e2e de uma fase abre com `goto(cena, {skipIntro:true})` e termina ao ver a fase em `state().save.done`. Não dependa de `Story` nem de `WorldMap`. A viagem completa pertence a `journey.spec.js`.
- `complete()` grava o save antes de qualquer animação.

### §11. Execução e isolamento entre agentes

- `package.json`: `"type":"module"`, `"private":true`, scripts `start` (`node scripts/serve.mjs`), `test` (`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`), `e2e` (`playwright test`), `check` (test + e2e). Única devDependency: `@playwright/test` **1.66.1** exata. Ela usa `chromium-1260`, já instalado.
- Instale com `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`. Só G1 roda `npm install`.
- `serve.mjs`: `PORT` (padrão 4173), raiz fixa em `phaser/`, bloqueia `..`, envia `Cache-Control: no-store`.
- `playwright.config.js`: lê `PORT`, `outputDir: test-results/${PORT}`, reporter `list`, `fullyParallel`, 4 workers, `webServer` com `reuseExistingServer: true`, viewport 854x480, projeto único `chromium`.
- **Cada grupo usa a própria porta: `PORT=41NN`, com NN = número do grupo** (G5 usa 4105). Sem isso, um agente apaga os resultados ou derruba o servidor do outro.
- Cada grupo roda só os próprios testes: `node --test tests/unit/<x>.test.js` e `PORT=41NN npx playwright test tests/e2e/<x>.spec.js`.
- Na onda 2, erro em cena de outro grupo não é seu. Registre no relatório e siga.
- Capturas de tela vão para `test-results/<porta>/`, ignorada pelo git.

### §12. Casca (G4)

- **Menu:** `sky-day`, `clouds`, `sea-far`, `wave` (com `waveOffset`), `deck`, Cirilo em `cirilo-idle`. Título desenhado com letras coloridas e contorno. Targets `menu.play`, `menu.help`, `menu.settings`.
- **Story:** `SLIDES[id] = [{ bg, actors:[{tex, anim?, x, y, scale?, flip?}], move:'zoomIn'|'zoomOut'|'panLeft'|'panRight', text }]`. O movimento é um tween em um container com margem de 8%, sem expor borda. Targets `story.next`, `story.skip`. View: `{ id, index, total }`.

| `id` | Slides | Conteúdo |
|---|---|---|
| `intro` | 5 | Cirilo Idelfonso Salvador, jovem curioso; a lenda da cidade do ouro na foz do Amazonas; a viagem de caravela; as criaturas da mata (silhuetas de `mula`, `boto`, `boitata`); a chegada à praia |
| `afterBeach` | 2 | o Curupira agradece pelas mudas; Tainá, navegadora e cartógrafa, conhece o caminho e **propõe** uma parceria: troca de mapas por histórias do mar |
| `afterAbyss` | 2 | o Saci ri e devolve a bússola; Tainá mostra o rio e conta a lenda da vitória-régia |
| `afterRiver` | 2 | a Iara e o Boto abrem passagem; a mula ilumina a trilha para o templo |
| `ending` | 4 | o portão abre; a cidade guarda saberes, não só ouro; Cirilo decide aprender e não levar nada; Tainá desenha o novo mapa com todos os amigos |

- Tainá pertence a um povo fictício do rio. Não cite povo real. Texto por slide: até 160 caracteres.
- **WorldMap:** nós em (150,330), (330,200), (520,300), (690,170). Cirilo anda até o nó tocado. Targets `map.beach|abyss|river|stairs`, `map.enter`, `map.back`, `map.settings`. View: `{ selected, unlocked:string[], stars }`.
- **Settings:** `settings.music`, `settings.sfx`, `settings.reset`, `settings.confirm`, `settings.back`. **Help:** `help.back`. **Pause:** `pause.resume`, `pause.retry`, `pause.settings`, `pause.map`; P e Esc continuam o jogo.
- **Victory:** `city`, personagens em festa, confete, total de estrelas. Targets `victory.menu`, `victory.map`. View: `{ stars }`.

### §13. Praia (G5)

- Mundo 3800x480, chão com topo em y=400. Barco em x=130, Cirilo inicia em x=290. Curupira em x=3560.
- Camadas e fator de rolagem: `sky-day` 0, `clouds` 0.1 com vento, `hills` 0.2, `sea-far` 0.3, `wave` 0.35 em duas fileiras com `waveOffset(t, 4000, 24)` e `waveOffset(t+1300, 5200, 18)`, `palms` 0.5, `sand` 1. Use TileSprite fixo na tela com `tilePositionX = scrollX * fator`.
- Caixotes (centro x; empilhados sobem 48): 760; 1240, 1288, 1288 sobre 1; 2050; 2620, 2668, 2716, 2668 sobre 1. Troncos (centro x, topo y): (980,310), (1720,320), (1860,250), (2360,310), (3060,320).
- Caranguejos (x, y dos pés): (560,400), (980,310), (1288,304), (1600,400), (1860,250), (2360,310), (2668,304), (3200,400). Cada um acena com seta pulsante no primeiro encontro. Ao toque, pula para o contador com `collect`. A história é "devolver ao mangue".
- Três pássaros cruzam a tela. A cada 5 a 8 s um solta `drop` perto de Cirilo. No acerto: `splat` no chapéu por 6 s e fala "Eca! Isso dá sorte?". Sem punição.
- Diálogo inicial: Cirilo pergunta onde fica a vila. A placa explica os caranguejos.
- Com menos de 6, o Curupira diz quantos faltam. Com 6 ou mais, `openOverlay('Woodcutters', {seed})`. No retorno, some os erros e chame `complete()`.
- View: `{ player:{x,y,grounded}, crabs, crabsNeeded:6, nextCrab:{x,y}|null, curupiraX, dialog:boolean }`. Target `beach.talk` aparece perto do Curupira; tecla E ou Enter também fala.

**`src/logic/woodcutters.js`** — duas mecânicas (interpretação do texto de 2015, decidida sem consulta):

```js
/** @typedef {{text:string, result:number, right:boolean, bag?:number}} Card */
export function createLevel1(rng); // -> { target, cards:Card[6], rightCount:3, maxErrors:3 }
export function pickLevel1(st, i); // -> { st, outcome:'hit'|'miss'|'repeat'|'solved'|'failed' } ; st guarda picked[], hits, errors
export function createLevel2(rng); // -> { target, start, cards:Card[8], attempts:4 }
export function checkLevel2(st, indexes); // -> { st, outcome:'empty'|'wrongMath'|'notZero'|'solved'|'failed', total, wrong:number[] }
export function solveLevel2(st); // -> number[] | null, menor seleção válida
```

- **Nível 1:** alvo 5 a 10, dificuldade 1 e 2. Exatamente 3 certas. Toque decide na hora. No terceiro erro o resultado é `failed`: gere rodada nova com uma certa já marcada.
- **Nível 2:** contador inicial `start` de 4 a 8. São 5 contas certas e 3 erradas. Cada sacola vale de −6 a +6, nunca 0. A seleção vence se todas as contas são certas e `start + soma das sacolas = 0`.
- O gerador garante uma solução de 2 ou 3 cartões, e a seleção das 5 certas não zera o contador.
- `empty` não gasta conferência. `wrongMath` e `notZero` gastam uma, contam um erro e mantêm a seleção. O jogo mostra o total com sinal. Na quarta sem vencer o resultado é `failed`: rodada nova com um cartão da solução já marcado.
- Exemplo: alvo 7, `start` 5. Certas: 3+4 (−3), 9−2 (−2), 5+2 (+4), 1+6 (−1), 10−3 (+2). Erradas: 4+4 (−5), 8−2 (+1), 3+5 (−4). Escolher 3+4 e 9−2 dá 5−3−2 = 0. Escolher 3+4 e 1+6 dá +1.
- Cena: cartões 150x120 (nível 1, 3x2) e 140x112 (nível 2, 4x2), com `woodcutter` e conta de 26 px. Targets `wood.card0..7`, `wood.check`. Teclado por `createFocus`.
- View: `{ level:1|2, target, cards:[{text,right,bag,selected}], counter, attempts, hits, errors, solution:number[] }`.

### §14. Abismo (G6)

**`src/logic/abyss.js`**:

```js
export const GEO = { islandW:160, optionW:70, gap:50, between:30, pitch:430, firstX:80, topY:320, steps:10, worldW:4860, deathY:540 }; // ilhas e opções na mesma altura
export function buildAbyss(rng); // -> Step[10]
/** @typedef {{ index, eq:Equation, options:[{slot:'near'|'far', value:number, right:boolean}, {...}], swap:boolean, difficulty:1|2|3|4 }} Step */
export function swapOptions(step); // -> Step com valores trocados de lugar
export function islandX(i); export function optionX(i, slot); // borda esquerda: firstX + pitch*i ; near = islandX(i)+islandW+gap ; far = near + optionW + between
export function simulateJump(centerX, dtSec, platforms /*{id,x,w,y}[]*/, phys); // pulo cheio em velocidade máxima -> id onde pousa ou null
```

- Dificuldade: travessias 0-2 = 1, 3-5 = 2, 6-7 = 3, 8-9 = 4. `swap` em 2, 5 e 8. A posição certa varia: nunca três iguais em seguida.
- As opções ficam **lado a lado**, nunca uma sobre a outra: `ilha 160 | 50 | near 70 | 30 | far 70 | 50 | ilha`. Uma opção acima da outra bloquearia a de baixo no pulo cheio.
- O salto direto entre ilhas mede 270 px. `maxSkip` = 220×0,967+28 ≈ 241 px.
- Simulado no planejamento a 30 e 60 fps, com todas as plataformas presentes: saída com o centro entre 10 e 106 px da ilha pousa em `near`; entre 112 e 196 px pousa em `far`. Nenhuma saída alcança a ilha seguinte.
- Depois do acerto, a travessia está resolvida: a outra opção fica sólida, apagada e **sem punição**. Queda depois do acerto devolve Cirilo à plataforma certa.
- Opções são plataformas de um lado (só `checkCollision.up`). O número fica em texto de 28 px na placa.
- Certa: brilha com ícone `icon-check`, toca `correct`. Três acertos seguidos sem erro chamam `gainBulb()`.
- Errada: `setLocked(true)` no pouso, treme 250 ms, cai. O jogador não pode pular dela. O `whirlwind` com o Saci devolve Cirilo ao centro da última ilha, `addError` mostra a conta resolvida, e a plataforma volta.
- Queda no vazio antes do acerto (`y > deathY`): volta à ilha, sem `addError`.
- Troca do Saci: aviso ao pisar na ilha, troca após 900 ms, uma vez. Durante o aviso o jogador fica travado.
- Fundo: `sky-dusk` 0, `mountains` 0.15, `jungle` 0.35, `mist` 0.6 em movimento. Rodapé com a conta em painel central (427,430).
- Final: última ilha com Tainá acenando.
- View: `{ step, equation, options:[{slot,value,right,x,y,w}], island:{x,w,y}, resolved, player:{x,y,grounded}, locked }` (`x` = borda esquerda no mundo, `y` = topo).

### §15. Rio (G7)

**`src/logic/river.js`**. Mapa 7x5: `#` pedra, `*` flor, `S` início, `G` alvo. `dir`: 0 cima, 1 direita, 2 baixo, 3 esquerda.

```js
export const RIVERS = [
 { slots: 4,  cmds: ['F','L','R'],      start: {x:1,y:2,dir:1}, map: ['.......','.......','.S..G..','.......','.......'] },
 { slots: 6,  cmds: ['F','L','R'],      start: {x:1,y:3,dir:1}, map: ['...#...','.....#.','..#G...','.S.*.#.','.......'] },
 { slots: 10, cmds: ['F','L','R','X3'], start: {x:0,y:4,dir:1}, map: ['.#....G','....#..','..#....','.....#.','S..*.#.'] },
 { slots: 11, cmds: ['F','L','R','X3'], start: {x:0,y:0,dir:1}, map: ['S..*#..','.##....','.#..#.#','..#...*','#...#.G'] }
];
export function runProgram(puzzle, program); // -> { outcome:'solved'|'crash'|'incomplete'|'invalid', steps:[{x,y,dir,block:number,got:string[]}], failBlock:number|null }
export function solveRiver(puzzle, cmds = puzzle.cmds, maxCost = 20); // -> string[] | null, menor custo (cada bloco, inclusive X3, custa 1)
```

- `X3` repete 3 vezes o bloco seguinte (`F`, `L` ou `R`). `X3` no fim ou seguido de `X3` dá `invalid`, com `failBlock`.
- Vence no instante em que a canoa está no alvo com todas as flores. O resto do programa não roda.
- Solver executado no planejamento: custos mínimos 3, 4, 9 e 10. Sem `X3`, os puzzles 3 e 4 custam 12 e 13, acima do limite. Soluções: `F F F`; `F F L F`; `X3 F L F X3 F R X3 F`; `X3 F R X3 F L X3 F R F`.
- `crash` chama `addError`. `incomplete` e `invalid` só explicam, sem gastar lâmpada.
- Dica: mostra o próximo bloco da solução mínima. A terceira dica do puzzle conta um erro.
- Layout: grade em (30,96), célula 52. Painel de blocos em x 420 a 834. Programa em até 2 fileiras de 6. Iara sobre o alvo e `boto` salta na vitória.
- Diálogo inicial da Iara explica com uma frase por puzzle. `X3` ganha explicação no puzzle 3.
- Targets `river.F`, `river.L`, `river.R`, `river.X3`, `river.slot0..10`, `river.clear`, `river.hint`, `river.run`. Teclado: seta para cima, esquerda e direita adicionam, `3` adiciona X3, Backspace remove, Enter rema.
- View: `{ puzzle, total:4, program, slots, solution, running, outcome }`.

### §16. Escadaria (G8)

**`src/logic/stairs.js`**. A silhueta de lado `n` tem as células `(x, n-1-h)` para `0 <= h <= x < n`, com y para baixo.

```js
export const SHAPES = { // [x,y]
 I2:[[0,0],[1,0]], I3:[[0,0],[1,0],[2,0]], I4:[[0,0],[1,0],[2,0],[3,0]], V3:[[0,0],[0,1],[1,1]], O4:[[0,0],[1,0],[0,1],[1,1]],
 L4:[[0,0],[0,1],[0,2],[1,2]], J4:[[1,0],[1,1],[1,2],[0,2]], T4:[[0,0],[1,0],[2,0],[1,1]], S4:[[1,0],[2,0],[0,1],[1,1]] };
export const STAIRS = [
 { n:3, rotate:false, pieces:[{t:'V3',r:3},{t:'I3',r:0},{t:'I2',r:0}] },
 { n:4, rotate:true,  pieces:[{t:'V3',r:0},{t:'I3',r:0},{t:'L4',r:0},{t:'O4',r:0}] },
 { n:6, rotate:true,  pieces:[{t:'V3',r:0},{t:'I2',r:0},{t:'L4',r:0},{t:'O4',r:0},{t:'J4',r:0},{t:'T4',r:0},{t:'S4',r:0}] }
];
export function rotated(t, r); // aplica (x,y)->(-y,x) r vezes e normaliza para mínimo (0,0)
export function targetCells(n);
export function createBoard(puzzle); // -> { puzzle, placed:[{piece,r,x,y}] }
export function canPlace(board, piece, r, x, y); export function place(board, piece, r, x, y); export function remove(board, piece); // imutáveis
export function remaining(board); // células que faltam
export function isSolved(board);
export function solveStairs(board); // -> [{piece,r,x,y}] que completa o tabuleiro atual, ou null
```

- Solver executado no planejamento: os puzzles têm 1, 1 e 59 soluções, com a peça sobrando incluída. Primeiras soluções `[tipo,r,x,y]`: `V3,3,1,0 · I3,0,0,2`; `I3,1,3,0 · L4,0,2,1 · V3,3,0,2`; `V3,3,4,0 · I2,0,3,2 · L4,3,3,2 · S4,1,2,3 · T4,2,0,4 · O4,0,4,4`.
- Arraste com o ponteiro e encaixe na célula mais próxima, com prévia da posição. Toque sem arrastar (menos de 8 px) gira. Encaixe inválido volta à bandeja sem punição.
- Dica: destaca a próxima peça de `solveStairs`. Se o estado atual não tem solução, avisa e oferece Limpar. A terceira dica do puzzle conta um erro.
- Teclado: 1 a 7 escolhe a peça, setas movem, R gira, Enter encaixa, Backspace devolve.
- Layout: células de 40, silhueta com base em y=380 e início em x=60. Bandeja em x 360 a 834, peças em meia escala com o número de blocos. Número de blocos que faltam em destaque.
- Concluída a escada, Cirilo sobe os degraus. Depois da terceira, `boitata` ilumina e `gate` abre com `city` ao fundo; então `complete()`.
- Fundo `sky-night` + `temple`. Diálogo inicial do Boitatá: guardião sábio, sem ameaça.
- Targets `stairs.piece0..6`, `stairs.rotate`, `stairs.hint`, `stairs.clear`.
- View: `{ puzzle, total:3, remaining, cell:40, origin:{x,y} /*canto da célula (0,0) na tela*/, pieces:[{t,r,placed}], solution:[{piece,r,x,y}], busy }`.
- O ponto agarrado de uma peça no e2e é o centro da célula `rotated(t,r)[0]`: o target `stairs.pieceN` cobre essa célula. Soltar o centro dela em `origin + (célula + 0.5) * 40` encaixa.

### §17. Áudio (G9)

- `synth.js`: osciladores com envelope, ruído filtrado, ganho mestre com compressor. Sem clique no início e no fim. Limite de 12 vozes.
- `songs.js`: dados puros `{ bpm, bars, tracks:[{wave, gain, notes:[[beat, midi, len]]}] }` em laço. Clima brasileiro suave: baião no menu e praia, percussão leve no abismo, valsa aquática no rio, tema solene e brilhante na escadaria, festa na vitória. Melodias originais.
- Agendamento com antecipação de 200 ms por `setInterval` de 50 ms, em tempo do `AudioContext`. Volume: música 0.25, efeitos 0.6.
- Testes: dados musicais válidos, nomes completos de §9 e máquina de estados com `AudioContext` falso.

### §18. Integração e polimento (G10)

- Jogar do início ao fim e corrigir. `missingTextures` e `loadFailures` vazios.
- Conferir captura de cada tela em 854x480 e 1708x960: sobreposição, corte de texto, contraste, borda de camada, personagem flutuando.
- Conferir memória: voltar ao mapa 10 vezes não acumula ouvintes nem objetos.
- Sem erro com `?canvas=1` (o `main.js` aceita esse parâmetro para forçar `Phaser.CANVAS`).

### §19. Notas da fundação (G1 concluído)

- `text()`, `panel()` e `burst()` ficam fixos na tela. Em objeto do mundo, use `.setScrollFactor(1)` e ajuste `depth`. Em Container, use `setScrollFactor(1, 1, true)`.
- Jogador no chão: `player.y = topo do chão + 2` (corpo 28x66, offset 18,12).
- `createPlayer` liga `collideWorldBounds`. No abismo, use limites mais altos que `deathY` ou desligue o limite de baixo.
- Guarde o jogador em `this.player`. O gancho, `complete()` e o smoke usam esse campo. O smoke usa `view.player` da Praia e anda a partir de x=290.
- Um `keydown` próprio ignora o evento se `this.dialogOpen` ou `event === this.uiEvent`.
- O evento RESUME entrega `(sys, data)`: teste `data?.woodcutters` no segundo argumento.
- `complete()` grava, mostra estrelas e vai para `Story` após `dur(2600)`. `initLevel` já toca `playMusic(levelId)` e define `this.skipIntro`.
- `closeOverlay` só retoma `from` se a cena estiver pausada. Overlay não faz fadeIn.
- `helpers.js` exporta também `goto`, `frames` e `targetPoint`. `hold` mede tempo de jogo.
- `bake.js` exporta `applyFrames`; `art/index.js` exporta `bakeSteps`. Os ícones são placeholders em `art/index.js` até G3.
- `audio.js` tem import estático: um erro de sintaxe nele derruba o jogo inteiro.
- Na onda paralela, o smoke exige `loadFailures` vazio: arquivo quebrado de outro grupo faz esse teste falhar.

- **Posições de camada usadas por G3 (y do topo):** praia: `clouds` 22, `hills` 150, `sea-far` 290, `wave` 322 e 356, `palms` 150, `sand` 400. Abismo: `mountains` 196, `jungle` 236, `mist` 372. Vitória: `city` 180. `riverbank`, `temple`, `map-bg` e `deck` são telas fixas. `temple` precisa de `sky-night` atrás. O `gate` quadro 1 tem o vão transparente.

### §20. Desvios aceitos na integração (G10)

- Os botões de toque aparecem só com ponteiro `coarse` ou após o primeiro toque, não por `?test=1`.
- O Saci esconde a bússola, não o chapéu.
- `?rs=1` reduz a resolução de render. Os testes usam 1; o jogo usa 2.
- `input.endTick()` impede que um pulo pedido expire sem passar por um tick. `isTouch()` e `onTouch(scene, fn)` informam o tipo de entrada.

## Risks / Trade-offs

- [Ajuste interno de `Frame` em `bakeSheet` usa campos não documentados] → versão do Phaser fixada em arquivo; teste e2e confere que `cirilo` mede 64x80 na tela.
- [Arte por código pode ficar simples] → dois grupos de arte, critérios visuais e grupo de polimento.
- [Fundação grande, sozinha na onda 1] → contrato fechado aqui, com código pronto nos pontos arriscados.
- [Alcance do pulo foi calculado e simulado, não jogado] → teste unitário com `simulateJump` e revisão em G10.
- [e2e de plataforma instável] → semente fixa, estado consultável e `teleport`, com pelo menos uma travessia real por teclado.
- [Fonte do sistema varia entre aparelhos] → caixas com folga de 15% e `wrap`.
- [Phaser 4.3.0 é recente] → recursos novos evitados, exceto gradientes, já testados.
- [Interpretação do nível 2 dos lenhadores] → regra única em §13, isolada em `woodcutters.js`.

## Migration Plan

O jogo é aditivo. Para voltar atrás, reverta o commit do PR. Não há dados a migrar.

## Open Questions

- Teste em celular real não faz parte dos testes automáticos.
- A faixa etária (7 a 11) é uma suposição, porque os documentos dizem apenas "infantil".
