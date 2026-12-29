# Tasks

> Execute todas as tasks dentro do worktree `worktrees/feature/clone-phaser`. Nunca edite a branch `master` diretamente.
> **Aprovação:** decidido sem consulta. O usuário autorizou execução sem pausas.
> **Base:** `origin/master`. O repositório não tem `develop` nem `main`.
> **Arquivos novos:** a regra "conteúdo exato" foi flexibilizada. Cada task dá responsabilidade, contrato (seção do design.md) e Done.
> **Commits:** só o orquestrador executa as tasks marcadas "(orquestrador)". Agentes de grupo não usam `git`.

## Plano de execução

| Onda | Grupos | Regra |
|---|---|---|
| 1 | G1 | sozinho |
| 2 | G2, G3, G4, G5 | paralelo, depois de G1 |
| 3 | G6, G7, G8, G9 | paralelo, depois de G1; roda após a onda 2 pelo limite de 4 agentes |
| 4 | G10 | sozinho, depois de G2 a G9 |
| 5 | T, P, Final | orquestrador |

**Regras para todo agente de grupo:**

- Leia design.md §1 a §11 e a seção do seu grupo. Leia o spec citado no grupo.
- Toque somente nos arquivos listados no grupo. Se o contrato impedir o trabalho, não edite arquivo alheio: registre no relatório.
- Use `PORT=41NN` (NN = grupo). Os comandos usam sintaxe do Git Bash, não do PowerShell. Não rode `npm install`, salvo G1.
- Abra as capturas de tela da sua parte e olhe o resultado antes de terminar.
- Não crie arquivo de imagem, som ou relatório. Não leia `.env*`.
- Relate: arquivos criados, saída dos testes, desvios do contrato e pendências.

## 0. Branch

- [x] 0.1 **Confirmar worktree `feature/clone-phaser` sincronizado com `origin/master`** (orquestrador)
  - **Comando:** `git fetch origin && git status -sb && git merge-base --is-ancestor origin/master HEAD`
  - **Done:** a branch é `feature/clone-phaser`, o último comando retorna 0 e o worktree contém `openspec/changes/clone-phaser/`.

---

## 1. G1 — Fundação

- **Onda:** 1. **Depende de:** 0.1. **Spec:** `game-shell`.
- **Arquivos permitidos (em `phaser/`):** todos os marcados `G1` em design.md §3, inclusive os stubs `G1→Gn`.
- **Validar sozinho (em `phaser/`):** `npm test && PORT=4101 npx playwright test tests/e2e/smoke.spec.js`

- [x] 1.1 **Criar projeto e ignores em `phaser/package.json`**
  - **Responsabilidade:** `package.json`, `.gitignore` (`node_modules/`, `test-results/`, `playwright-report/`) e `package-lock.json`. Rodar `npm install` sem baixar navegador.
  - **Contrato:** design.md §11
  - **Done:** `npx playwright --version` mostra 1.66.1 e `dependencies` não existe.

- [x] 1.2 **Baixar Phaser em `phaser/vendor/phaser.min.js`**
  - **Responsabilidade:** baixar o tgz em pasta temporária, conferir o sha512 `3/VFxWdV8JAS2CFrvYkvnzVb893g4fKEhFaSpcYCJZ58vxDFYrdVi8/q8dVrI0+bvYON4emLxDf2s0uirufBgQ==`, copiar `package/dist/phaser.min.js` e `package/LICENSE.md` (como `LICENSE-phaser.md`).
  - **Contrato:** design.md §1 e §2
  - **Done:** o hash confere e a licença MIT está na pasta.

- [x] 1.3 **Criar servidor estático em `phaser/scripts/serve.mjs`**
  - **Responsabilidade:** servir `phaser/` com MIME correto, porta por `PORT` e bloqueio de caminho externo.
  - **Contrato:** design.md §11
  - **Done:** `/src/main.js` responde `text/javascript`; `/../README.md` não responde 200.

- [x] 1.4 **Criar página em `phaser/index.html`**
  - **Responsabilidade:** carregar o vendor e `src/main.js`; `#game` em tela cheia; favicon em data URI; aviso "Gire o aparelho" por CSS em retrato com `pointer: coarse`; `touch-action: none`; `lang="pt-BR"`.
  - **Contrato:** design.md §2 e §6
  - **Done:** a página abre sem 404 no console.

- [x] 1.5 **Criar constantes em `phaser/src/constants.js`**
  - **Responsabilidade:** constantes, paleta e física. Criar também `src/phaser.js` (§5).
  - **Contrato:** design.md §4
  - **Done:** valores iguais aos do contrato.

- [x] 1.6 **Criar RNG e movimento em `phaser/src/logic/motion.js`**
  - **Responsabilidade:** `rng.js` e `motion.js`, com o porte de `cenario.cs` e `ondas.cs` sem deriva.
  - **Contrato:** design.md §5
  - **Done:** testes: mesma semente dá a mesma sequência; `waveOffset` volta a 0 após 1000 períodos; `smoothDamp` não ultrapassa o alvo; resultado igual a 30 e 120 fps com tolerância de 2%.

- [x] 1.7 **Criar equações em `phaser/src/logic/equations.js`**
  - **Responsabilidade:** gerar e avaliar contas, sem `eval`.
  - **Contrato:** design.md §5
  - **Done:** testes com 1000 sementes por dificuldade: `evaluate(text) === result`, sem negativo, `distractor` diferente do resultado.

- [x] 1.8 **Criar save em `phaser/src/logic/save.js`**
  - **Responsabilidade:** regras de progresso puras.
  - **Contrato:** design.md §5
  - **Done:** testes cobrem JSON inválido, campo com tipo errado, melhor resultado e desbloqueio.

- [x] 1.9 **Criar núcleo de serviços em `phaser/src/core/store.js`**
  - **Responsabilidade:** `flags.js`, `store.js` e `test-hook.js`.
  - **Contrato:** design.md §5 e §10
  - **Done:** com `localStorage` que lança erro, o jogo abre e `store.update` funciona em memória.

- [x] 1.10 **Criar cenas base em `phaser/src/core/level-scene.js`**
  - **Responsabilidade:** `base-scene.js`, `level-scene.js` e `input.js`.
  - **Contrato:** design.md §6
  - **Done:** nenhum uso de `setBounds` ou `startFollow` da câmera; pulo entra por evento e não por `JustDown`.

- [x] 1.11 **Criar kit de UI em `phaser/src/ui/widgets.js`**
  - **Responsabilidade:** `widgets.js`, `hud.js`, `dialog.js`, `touch.js` e `focus.js`, com acabamento final: sombra, realce, resposta ao toque.
  - **Contrato:** design.md §8
  - **Done:** botão reage a mouse, toque e teclado; dois toques simultâneos funcionam.

- [x] 1.12 **Criar jogador em `phaser/src/entities/player.js`**
  - **Responsabilidade:** movimento, pulo com coyote e buffer, animações, poeira e fala.
  - **Contrato:** design.md §6
  - **Done:** no smoke, andar por 1 s desloca entre 180 e 230 px e o pulo com a tecla segurada por 450 ms sobe entre 100 e 118 px.

- [x] 1.13 **Criar base da arte em `phaser/src/art/bake.js`**
  - **Responsabilidade:** `bake.js` com o código do contrato, `manifest.js` com TODAS as chaves e `index.js` com placeholders. Stubs de `characters.js`, `creatures.js`, `scenery.js`, `props.js` e `icons.js` exportam a função `bake…` vazia.
  - **Contrato:** design.md §7
  - **Done:** toda chave de §7 existe no jogo com o tamanho do contrato, mesmo sem arte.

- [x] 1.14 **Criar stub de áudio em `phaser/src/audio/audio.js`**
  - **Responsabilidade:** API completa que guarda estado sem tocar som.
  - **Contrato:** design.md §9
  - **Done:** todos os métodos podem ser chamados antes de `unlock`.

- [x] 1.15 **Criar inicialização e stubs de cena em `phaser/src/main.js`**
  - **Responsabilidade:** `main.js` (com `?canvas=1` e carga tolerante de §6), `scenes/boot.js` com barra de progresso e um stub por cena. Stub de fase: `LevelScene` com chão, jogador ou painel vazio e botão `stub.done` que chama `complete()`. `data/slides.js` com um slide de exemplo por `id`.
  - **Contrato:** design.md §3, §6 e §12
  - **Done:** todas as 13 cenas abrem por `goto` sem erro; um erro de sintaxe proposital em um stub aparece em `loadFailures` e o jogo abre.

- [x] 1.16 **Criar testes da fundação em `phaser/tests/unit/foundation.test.js`**
  - **Responsabilidade:** `foundation.test.js`; `integration/modules.test.js` (imports relativos existem, `src/logic` não importa Phaser nem DOM, nenhuma mídia em `phaser/` fora de `node_modules`); `playwright.config.js`; `e2e/helpers.js`; `e2e/smoke.spec.js` (boot, todas as cenas, WebGL e `?canvas=1`, pausa e retomada, jogador). O smoke roda também depois da troca dos stubs: não use `stub.done` nem a geometria do stub, abra fases com `{skipIntro:true}` e meça só deslocamentos.
  - **Contrato:** design.md §3, §10 e §11
  - **Done:** `npm test` e o smoke passam.

- [x] 1.17 **Commit + push do grupo 1** (orquestrador)
  - **Comando:** `git add phaser && git commit -m "feat(phaser): fundação do clone em Phaser 4" && git push -u origin feature/clone-phaser`
  - **Done:** testes do grupo re-executados com sucesso e `git log --oneline -1` mostra o commit.

---

## 2. G2 — Arte de personagens e criaturas

- **Onda:** 2. **Depende de:** G1. **Spec:** `game-shell` (arte própria), `story-map` (representação respeitosa).
- **Arquivos permitidos (em `phaser/`):** `src/art/characters.js`, `src/art/creatures.js`, `tests/e2e/art-characters.spec.js`
- **Validar sozinho (em `phaser/`):** `PORT=4102 npx playwright test tests/e2e/art-characters.spec.js`

- [x] 2.1 **Desenhar Cirilo, Tainá, lenhador e retratos em `phaser/src/art/characters.js`**
  - **Responsabilidade:** `bakeCharacters(scene)` com todos os quadros. Silhueta clara, rosto expressivo, corrida com braços e pernas alternados.
  - **Contrato:** design.md §4 e §7
  - **Done:** as chaves saem de `missingTextures` e os quadros da corrida são visivelmente diferentes.

- [x] 2.2 **Desenhar criaturas em `phaser/src/art/creatures.js`**
  - **Responsabilidade:** `bakeCreatures(scene)`. Cada figura é reconhecível em 64 px. Saci sem cachimbo, Curupira com pés para trás, Boitatá sábio.
  - **Contrato:** design.md §4 e §7
  - **Done:** as chaves saem de `missingTextures`.

- [x] 2.3 **Criar galeria de verificação em `phaser/tests/e2e/art-characters.spec.js`**
  - **Responsabilidade:** montar uma cena vazia pelo gancho, exibir todos os quadros sobre fundo claro e escuro e salvar capturas. Conferir tamanho e pixels não vazios por quadro.
  - **Contrato:** design.md §10 e §11
  - **Done:** o teste passa e o agente revisou as capturas em pelo menos duas rodadas de melhoria.

- [x] 2.4 **Commit + push do grupo 2** (orquestrador)
  - **Comando:** `git add phaser/src/art/characters.js phaser/src/art/creatures.js phaser/tests/e2e/art-characters.spec.js && git commit -m "feat(phaser): arte de personagens e criaturas" && git push -u origin feature/clone-phaser`
  - **Done:** testes do grupo re-executados com sucesso e `git log --oneline -1` mostra o commit.

---

## 3. G3 — Arte de cenário, objetos e ícones

- **Onda:** 2. **Depende de:** G1. **Spec:** `game-shell` (arte própria).
- **Arquivos permitidos (em `phaser/`):** `src/art/scenery.js`, `src/art/props.js`, `src/art/icons.js`, `tests/e2e/art-scenery.spec.js`
- **Validar sozinho (em `phaser/`):** `PORT=4103 npx playwright test tests/e2e/art-scenery.spec.js`

- [x] 3.1 **Desenhar cenários em `phaser/src/art/scenery.js`**
  - **Responsabilidade:** `bakeScenery(scene)`. Profundidade por cor: longe claro e frio, perto saturado e escuro. Variação por `createRng` com semente fixa.
  - **Contrato:** design.md §4 e §7
  - **Done:** camadas de 854 repetem sem emenda visível em captura com `tilePositionX = 427`.

- [x] 3.2 **Desenhar objetos em `phaser/src/art/props.js`**
  - **Responsabilidade:** `bakeProps(scene)`. Topo de `crate`, `log`, `island` e `option` coincide com y=0 da textura.
  - **Contrato:** design.md §7
  - **Done:** as chaves saem de `missingTextures`; `block` tem 8 cores distinguíveis também por marca.

- [x] 3.3 **Desenhar ícones em `phaser/src/art/icons.js`**
  - **Responsabilidade:** `bakeIcons(scene)` com traço grosso e uniforme.
  - **Contrato:** design.md §7
  - **Done:** cada ícone é legível em 28 px na captura.

- [x] 3.4 **Criar galeria de verificação em `phaser/tests/e2e/art-scenery.spec.js`**
  - **Responsabilidade:** exibir camadas compostas por fase, objetos e ícones; salvar capturas; conferir tamanho e pixels não vazios.
  - **Contrato:** design.md §10 e §11
  - **Done:** o teste passa e o agente revisou as capturas em pelo menos duas rodadas de melhoria.

- [x] 3.5 **Commit + push do grupo 3** (orquestrador)
  - **Comando:** `git add phaser/src/art/scenery.js phaser/src/art/props.js phaser/src/art/icons.js phaser/tests/e2e/art-scenery.spec.js && git commit -m "feat(phaser): arte de cenário, objetos e ícones" && git push -u origin feature/clone-phaser`
  - **Done:** testes do grupo re-executados com sucesso e `git log --oneline -1` mostra o commit.

---

## 4. G4 — Casca, história e mapa

- **Onda:** 2. **Depende de:** G1. **Spec:** `game-shell`, `story-map`.
- **Arquivos permitidos (em `phaser/`):** `src/data/slides.js`, `src/scenes/{menu,story,world-map,settings,help,pause,victory}.js`, `tests/e2e/shell.spec.js`
- **Validar sozinho (em `phaser/`):** `PORT=4104 npx playwright test tests/e2e/shell.spec.js`

- [x] 4.1 **Escrever roteiro em `phaser/src/data/slides.js`**
  - **Responsabilidade:** textos em PT-BR e composição dos slides.
  - **Contrato:** design.md §12
  - **Done:** os 5 `id` existem com o número de slides da tabela e textos de até 160 caracteres.

- [x] 4.2 **Criar menu em `phaser/src/scenes/menu.js`**
  - **Responsabilidade:** menu animado com foco por teclado.
  - **Contrato:** design.md §12
  - **Done:** "CONTINUAR" aparece quando existe progresso.

- [x] 4.3 **Criar história em `phaser/src/scenes/story.js`**
  - **Responsabilidade:** slides com zoom ou pan, avançar e pular.
  - **Contrato:** design.md §6 e §12
  - **Done:** nenhuma borda do fundo aparece durante o movimento.

- [x] 4.4 **Criar mapa em `phaser/src/scenes/world-map.js`**
  - **Responsabilidade:** nós, trilha pontilhada, Cirilo andando, estrelas e cadeado.
  - **Contrato:** design.md §6 e §12
  - **Done:** fase bloqueada não abre e mostra aviso.

- [x] 4.5 **Criar configurações em `phaser/src/scenes/settings.js`**
  - **Responsabilidade:** música, sons e apagar com confirmação.
  - **Contrato:** design.md §9 e §12
  - **Done:** o valor permanece após recarregar.

- [x] 4.6 **Criar ajuda em `phaser/src/scenes/help.js`**
  - **Responsabilidade:** controles e ideias do jogo com ícones.
  - **Contrato:** design.md §12
  - **Done:** cabe em uma tela sem rolagem.

- [x] 4.7 **Criar pausa em `phaser/src/scenes/pause.js`**
  - **Responsabilidade:** continuar, recomeçar, configurações e mapa; funciona também sobre `Woodcutters`.
  - **Contrato:** design.md §6 e §12
  - **Done:** recomeçar a partir de `Woodcutters` reinicia a Praia.

- [x] 4.8 **Criar vitória em `phaser/src/scenes/victory.js`**
  - **Responsabilidade:** festa final com total de estrelas.
  - **Contrato:** design.md §12
  - **Done:** mostra o total do save.

- [x] 4.9 **Criar e2e da casca em `phaser/tests/e2e/shell.spec.js`**
  - **Responsabilidade:** cenários de UC-01 e UC-02 e a vitória.
  - **Contrato:** design.md §10
  - **Done:** o arquivo passa duas vezes seguidas.

- [x] 4.10 **Commit + push do grupo 4** (orquestrador)
  - **Comando:** `git add phaser/src/data/slides.js phaser/src/scenes/menu.js phaser/src/scenes/story.js phaser/src/scenes/world-map.js phaser/src/scenes/settings.js phaser/src/scenes/help.js phaser/src/scenes/pause.js phaser/src/scenes/victory.js phaser/tests/e2e/shell.spec.js && git commit -m "feat(phaser): menu, história, mapa e telas de apoio" && git push -u origin feature/clone-phaser`
  - **Done:** testes do grupo re-executados com sucesso e `git log --oneline -1` mostra o commit.

---

## 5. G5 — Praia e lenhadores

- **Onda:** 2. **Depende de:** G1. **Spec:** `beach-level`.
- **Arquivos permitidos (em `phaser/`):** `src/logic/woodcutters.js`, `src/scenes/beach.js`, `src/scenes/woodcutters.js`, `tests/unit/woodcutters.test.js`, `tests/e2e/beach.spec.js`
- **Validar sozinho (em `phaser/`):** `node --test tests/unit/woodcutters.test.js && PORT=4105 npx playwright test tests/e2e/beach.spec.js`

- [x] 5.1 **Criar regras dos lenhadores em `phaser/src/logic/woodcutters.js`**
  - **Responsabilidade:** geração e avaliação dos dois níveis.
  - **Contrato:** design.md §13
  - **Done:** função pura, com estado imutável.

- [x] 5.2 **Testar regras em `phaser/tests/unit/woodcutters.test.js`**
  - **Responsabilidade:** 500 sementes por nível, exemplo do contrato e todos os `outcome`.
  - **Contrato:** design.md §13
  - **Done:** os testes passam.

- [x] 5.3 **Criar praia em `phaser/src/scenes/beach.js`**
  - **Responsabilidade:** fase com camadas, ondas, caranguejos, pássaros, diálogos e ligação com o desafio.
  - **Contrato:** design.md §6 e §13
  - **Done:** com 4 caranguejos o desafio não abre; com 6 abre.

- [x] 5.4 **Criar desafio em `phaser/src/scenes/woodcutters.js`**
  - **Responsabilidade:** quadro do Curupira com os dois níveis e dicas nas rodadas novas.
  - **Contrato:** design.md §6 e §13
  - **Done:** jogável só com teclado e só com toque.

- [x] 5.5 **Criar e2e da praia em `phaser/tests/e2e/beach.spec.js`**
  - **Responsabilidade:** recolher ao menos um caranguejo por teclado, os outros com `teleport`; testar bloqueio com 4; resolver os níveis por toque nos cartões; confirmar `beach` em `save.done`.
  - **Contrato:** design.md §10 e §13
  - **Done:** o arquivo passa duas vezes seguidas.

- [x] 5.6 **Commit + push do grupo 5** (orquestrador)
  - **Comando:** `git add phaser/src/logic/woodcutters.js phaser/src/scenes/beach.js phaser/src/scenes/woodcutters.js phaser/tests/unit/woodcutters.test.js phaser/tests/e2e/beach.spec.js && git commit -m "feat(phaser): praia da chegada e desafio dos lenhadores" && git push -u origin feature/clone-phaser`
  - **Done:** testes do grupo re-executados com sucesso e `git log --oneline -1` mostra o commit.

---

## 6. G6 — Abismo do Saci

- **Onda:** 3. **Depende de:** G1. **Spec:** `abyss-level`.
- **Arquivos permitidos (em `phaser/`):** `src/logic/abyss.js`, `src/scenes/abyss.js`, `tests/unit/abyss.test.js`, `tests/e2e/abyss.spec.js`
- **Validar sozinho (em `phaser/`):** `node --test tests/unit/abyss.test.js && PORT=4106 npx playwright test tests/e2e/abyss.spec.js`

- [ ] 6.1 **Criar plano do abismo em `phaser/src/logic/abyss.js`**
  - **Responsabilidade:** geometria e travessias.
  - **Contrato:** design.md §14
  - **Done:** função pura.

- [ ] 6.2 **Testar plano em `phaser/tests/unit/abyss.test.js`**
  - **Responsabilidade:** 500 sementes: uma opção certa, valores diferentes, sem três posições iguais seguidas, `maxSkip` menor que 270. Com `simulateJump` a 30 e 60 fps e as DUAS opções presentes, existe faixa de saída de pelo menos 60 px para cada opção e nenhuma saída da ilha alcança a ilha seguinte.
  - **Contrato:** design.md §5 e §14
  - **Done:** os testes passam.

- [ ] 6.3 **Criar fase em `phaser/src/scenes/abyss.js`**
  - **Responsabilidade:** plataformas, queda com redemoinho, troca do Saci e rodapé com a conta.
  - **Contrato:** design.md §6 e §14
  - **Done:** o jogador nunca pula a partir da plataforma errada; depois do acerto a outra opção não pune.

- [ ] 6.4 **Criar e2e do abismo em `phaser/tests/e2e/abyss.spec.js`**
  - **Responsabilidade:** uma travessia real por teclado, um erro com volta e lâmpada perdida, o resto com `teleport` sobre a opção certa.
  - **Contrato:** design.md §10 e §14
  - **Done:** o arquivo passa duas vezes seguidas.

- [ ] 6.5 **Commit + push do grupo 6** (orquestrador)
  - **Comando:** `git add phaser/src/logic/abyss.js phaser/src/scenes/abyss.js phaser/tests/unit/abyss.test.js phaser/tests/e2e/abyss.spec.js && git commit -m "feat(phaser): abismo do Saci" && git push -u origin feature/clone-phaser`
  - **Done:** testes do grupo re-executados com sucesso e `git log --oneline -1` mostra o commit.

---

## 7. G7 — Rio da Iara

- **Onda:** 3. **Depende de:** G1. **Spec:** `river-level`.
- **Arquivos permitidos (em `phaser/`):** `src/logic/river.js`, `src/scenes/river.js`, `tests/unit/river.test.js`, `tests/e2e/river.spec.js`
- **Validar sozinho (em `phaser/`):** `node --test tests/unit/river.test.js && PORT=4107 npx playwright test tests/e2e/river.spec.js`

- [ ] 7.1 **Criar interpretador e solver em `phaser/src/logic/river.js`**
  - **Responsabilidade:** dados dos 4 puzzles, execução e solver.
  - **Contrato:** design.md §15
  - **Done:** função pura.

- [ ] 7.2 **Testar interpretador em `phaser/tests/unit/river.test.js`**
  - **Responsabilidade:** custos mínimos 3, 4, 9 e 10; sem `X3` 12 e 13 nos puzzles 3 e 4; cada `outcome`; `failBlock` correto.
  - **Contrato:** design.md §15
  - **Done:** os testes passam.

- [ ] 7.3 **Criar fase em `phaser/src/scenes/river.js`**
  - **Responsabilidade:** grade, painel de blocos, animação da canoa, destaque do bloco em execução e dicas.
  - **Contrato:** design.md §6 e §15
  - **Done:** o programa permanece após uma batida.

- [ ] 7.4 **Criar e2e do rio em `phaser/tests/e2e/river.spec.js`**
  - **Responsabilidade:** montar as soluções por toque, um puzzle por teclado, uma batida e a remoção de um bloco.
  - **Contrato:** design.md §10 e §15
  - **Done:** o arquivo passa duas vezes seguidas.

- [ ] 7.5 **Commit + push do grupo 7** (orquestrador)
  - **Comando:** `git add phaser/src/logic/river.js phaser/src/scenes/river.js phaser/tests/unit/river.test.js phaser/tests/e2e/river.spec.js && git commit -m "feat(phaser): rio da Iara" && git push -u origin feature/clone-phaser`
  - **Done:** testes do grupo re-executados com sucesso e `git log --oneline -1` mostra o commit.

---

## 8. G8 — Escadaria do Boitatá

- **Onda:** 3. **Depende de:** G1. **Spec:** `stairs-level`.
- **Arquivos permitidos (em `phaser/`):** `src/logic/stairs.js`, `src/scenes/stairs.js`, `tests/unit/stairs.test.js`, `tests/e2e/stairs.spec.js`
- **Validar sozinho (em `phaser/`):** `node --test tests/unit/stairs.test.js && PORT=4108 npx playwright test tests/e2e/stairs.spec.js`

- [ ] 8.1 **Criar tabuleiro e solver em `phaser/src/logic/stairs.js`**
  - **Responsabilidade:** formas, rotação, encaixe e solver.
  - **Contrato:** design.md §16
  - **Done:** função pura; o solver responde em menos de 50 ms nos 3 puzzles.

- [ ] 8.2 **Testar tabuleiro em `phaser/tests/unit/stairs.test.js`**
  - **Responsabilidade:** 4 giros voltam à forma inicial; encaixe inválido; soluções do contrato resolvem; tabuleiro sem saída retorna `null`.
  - **Contrato:** design.md §16
  - **Done:** os testes passam.

- [ ] 8.3 **Criar fase em `phaser/src/scenes/stairs.js`**
  - **Responsabilidade:** arraste, prévia, rotação, subida de Cirilo e abertura do portão.
  - **Contrato:** design.md §6 e §16
  - **Done:** jogável só com teclado e só com toque.

- [ ] 8.4 **Criar e2e da escadaria em `phaser/tests/e2e/stairs.spec.js`**
  - **Responsabilidade:** um encaixe inválido, uma dica, os 3 puzzles por arraste e `stairs` em `save.done`.
  - **Contrato:** design.md §10 e §16
  - **Done:** o arquivo passa duas vezes seguidas.

- [ ] 8.5 **Commit + push do grupo 8** (orquestrador)
  - **Comando:** `git add phaser/src/logic/stairs.js phaser/src/scenes/stairs.js phaser/tests/unit/stairs.test.js phaser/tests/e2e/stairs.spec.js && git commit -m "feat(phaser): escadaria do Boitatá" && git push -u origin feature/clone-phaser`
  - **Done:** testes do grupo re-executados com sucesso e `git log --oneline -1` mostra o commit.

---

## 9. G9 — Áudio

- **Onda:** 3. **Depende de:** G1. **Spec:** `game-shell` (arte e som próprios).
- **Arquivos permitidos (em `phaser/`):** `src/audio/audio.js`, `src/audio/synth.js`, `src/audio/songs.js`, `tests/unit/audio.test.js`
- **Validar sozinho (em `phaser/`):** `node --test tests/unit/audio.test.js && PORT=4109 npx playwright test tests/e2e/smoke.spec.js`

- [ ] 9.1 **Criar sintetizador em `phaser/src/audio/synth.js`**
  - **Responsabilidade:** vozes, ruído, envelopes e os 16 efeitos.
  - **Contrato:** design.md §17
  - **Done:** todos os nomes de §9 existem.

- [ ] 9.2 **Compor músicas em `phaser/src/audio/songs.js`**
  - **Responsabilidade:** 6 músicas originais em dados puros, com pelo menos 16 tempos e duas trilhas.
  - **Contrato:** design.md §17
  - **Done:** nenhuma nota passa do fim do laço.

- [ ] 9.3 **Substituir stub de áudio em `phaser/src/audio/audio.js`**
  - **Responsabilidade:** agendador, volumes e ciclo de vida, com a mesma API do stub.
  - **Contrato:** design.md §9 e §17
  - **Done:** sem `AudioContext`, nenhuma chamada gera erro.

- [ ] 9.4 **Testar áudio em `phaser/tests/unit/audio.test.js`**
  - **Responsabilidade:** dados musicais, nomes e estados com contexto falso.
  - **Contrato:** design.md §17
  - **Done:** os testes passam e o smoke continua verde.

- [ ] 9.5 **Commit + push do grupo 9** (orquestrador)
  - **Comando:** `git add phaser/src/audio/audio.js phaser/src/audio/synth.js phaser/src/audio/songs.js phaser/tests/unit/audio.test.js && git commit -m "feat(phaser): música e efeitos sintetizados" && git push -u origin feature/clone-phaser`
  - **Done:** testes do grupo re-executados com sucesso e `git log --oneline -1` mostra o commit.

---

## 10. G10 — Integração e polimento

- **Onda:** 4. **Depende de:** G2 a G9. **Spec:** todos.
- **Arquivos permitidos (em `phaser/`):** qualquer arquivo de `src/` e `tests/` já existente, e `index.html`. Não mude os dados de puzzle.
- **Validar sozinho (em `phaser/`):** `npm test && PORT=4110 npx playwright test`

- [ ] 10.1 **Resolver integração em `phaser/src/main.js`**
  - **Responsabilidade:** jogar do menu à vitória, corrigir falhas e desvios relatados pelos grupos.
  - **Contrato:** design.md §18
  - **Done:** `missingTextures`, `loadFailures` e `errors` vazios em todas as cenas.

- [ ] 10.2 **Polir visual em `phaser/src/scenes/beach.js`**
  - **Responsabilidade:** revisar capturas de TODAS as cenas em 854x480 e 1708x960; corrigir sobreposição, corte de texto, contraste, escala e transições no arquivo de cada cena.
  - **Contrato:** design.md §18 e ux-design.md
  - **Done:** nenhum defeito listado em §18 permanece nas capturas finais.

- [ ] 10.3 **Equilibrar jogo em `phaser/src/scenes/abyss.js`**
  - **Responsabilidade:** revisar ritmo, dicas, diálogos curtos e volume no arquivo de cada fase.
  - **Contrato:** design.md §18 e specs
  - **Done:** cada fase pode ser concluída sem dica por quem segue as instruções da tela.

- [ ] 10.4 **Conferir memória e Canvas em `phaser/src/core/base-scene.js`**
  - **Responsabilidade:** 10 idas ao mapa sem crescer ouvintes; jogo completo com `?canvas=1`.
  - **Contrato:** design.md §18
  - **Done:** contagem de ouvintes e objetos estável.

- [ ] 10.5 **Commit + push do grupo 10** (orquestrador)
  - **Comando:** `git add phaser && git commit -m "feat(phaser): integração e polimento" && git push -u origin feature/clone-phaser`
  - **Done:** testes do grupo re-executados com sucesso e `git log --oneline -1` mostra o commit.

---

## T. Testes (obrigatório)

> Um agente novo escreve T.1 a T.3 (porta 4120). O orquestrador re-executa tudo.
> Arquivos permitidos: `phaser/tests/integration/campaign.test.js`, `phaser/tests/e2e/journey.spec.js`, `phaser/tests/e2e/offline.spec.js`. Defeito em `src/` volta para um agente novo de correção.

- [ ] T.1 **Testes unitários**
  - **Comando:** `cd phaser && node --test "tests/unit/**/*.test.js"`
  - **Done:** todos os testes passam na sessão atual.

- [ ] T.2 **Testes de integração em `phaser/tests/integration/campaign.test.js`**
  - **Responsabilidade:** simular a campanha só com a lógica: gerar cada fase, resolver com os solvers, gravar resultados, serializar, recarregar e conferir desbloqueio e 12 estrelas.
  - **Comando:** `cd phaser && node --test "tests/integration/**/*.test.js"`
  - **Done:** todos os testes passam na sessão atual.

- [ ] T.3 **Testes end-to-end em `phaser/tests/e2e/journey.spec.js` e `phaser/tests/e2e/offline.spec.js`**
  - **Responsabilidade:** `journey` joga do menu à vitória em um save vazio, com recarga no meio. `offline` confere que nenhuma requisição sai da origem local, que o jogo segue após a rede cair e que `localStorage` bloqueado não impede jogar.
  - **Comando:** `cd phaser && PORT=4120 npm run e2e`
  - **Done:** todos os testes passam na sessão atual, com todos os `*.spec.js`.

- [ ] T.4 **Commit + push dos testes** (orquestrador)
  - **Comando:** `git add phaser/tests && git commit -m "test(phaser): campanha completa, jornada e offline" && git push`
  - **Done:** `git log --oneline -1` mostra o commit acima.

---

## P. Pré-PR

- [ ] P.1 **Atualizar documentação em `README.md` e `AGENTS.md`**
  - **O que mudar:** `README.md` ganha a seção do clone: como executar (`npm start` ou `python -m http.server`), testar, controles, arquitetura e licença do Phaser. `AGENTS.md` não existe na raiz e deve ser criado, com invariantes de design.md §2, §3 e §11.
  - **Done:** os dois arquivos descrevem `phaser/` e os comandos citados foram executados.

- [ ] P.2 **Registrar no MemoryGraph**
  - **Comando:** `memorygraph store ...` com tag `project:aventurasnobrasil-old01`: decisão da stack, câmera de origem 0 com zoom 2, `source.resolution` e perda de toque em `JustDown`.
  - **Done:** `memorygraph search --tags "project:aventurasnobrasil-old01" --limit 5` mostra os registros.

- [ ] P.3 **Arquivar a change OpenSpec no worktree**
  - **Comando:** `/openspec-archive-change clone-phaser`
  - **Done:** `openspec/changes/archive/` contém a change e `openspec/specs/` contém as 6 capabilities.

- [ ] P.4 **Sincronizar com `origin/master`**
  - **Comando:** `git fetch origin && git merge origin/master`
  - **Done:** merge sem conflitos pendentes.

- [ ] P.5 **Re-executar todos os testes após o merge**
  - **Comando:** `cd phaser && npm run check`
  - **Done:** todos os testes passam na sessão atual.

- [ ] P.6 **Commit + push final**
  - **Comando:** `git add README.md AGENTS.md openspec phaser && git commit -m "chore: pre-PR do clone em Phaser" && git push`
  - **Done:** `git status` limpo e branch remota igual à local.

---

## Final. PR

- [ ] Final.1 **Criar Pull Request via MCP do GitHub**
  - **Autorização:** o orquestrador confirma se o pedido original cobre execução de ponta a ponta. Se não cobre, pede autorização explícita.
  - **Source → Target:** `feature/clone-phaser` → `master` (o repositório não tem `develop`).
  - **Merge:** Squash merge. Título: `feat: clone de Aventuras no Brasil em Phaser 4`.
  - **Done:** o PR existe, não tem conflitos e indica Squash merge.

- [ ] Final.2 **[MANUAL] Revisão e merge pelo usuário**
  - O agente nunca faz o merge do PR.

- [ ] Final.3 **Cleanup após o merge**
  - **Comando:** na raiz do repositório principal: `git worktree remove worktrees/feature/clone-phaser && git worktree prune && git checkout master && git pull`
  - **Done:** `git worktree list` mostra apenas o repositório raiz.
