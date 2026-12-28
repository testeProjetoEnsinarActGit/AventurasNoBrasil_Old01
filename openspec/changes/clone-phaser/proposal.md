## Why

O projeto Unity de 2015 descreve um jogo educativo que nunca foi implementado e depende de um editor obsoleto. Um clone leve em Phaser entrega o jogo completo, no navegador, a partir dos documentos de design originais.

## What Changes

- Nova pasta `phaser/` com um jogo completo em JavaScript puro e Phaser 4.3.0 versionado em `phaser/vendor/`.
- Quatro fases com ideias distintas: praia com lenhadores, plataformas com contas, blocos de comando e blocos de encaixe.
- Menu, história em slides, mapa de fases, pausa, ajuda, configurações, progresso salvo e tela de vitória.
- Arte e som gerados por código. Nenhum asset do repositório original é usado.
- Testes unitários, de integração e e2e.
- Os três scripts originais têm equivalente: movimento, seguimento suave e ondas (sem a deriva do original).
- O projeto Unity não muda.

## Capabilities

### New Capabilities
- `game-shell`: boot, menu, configurações, ajuda, pausa, controles, escala, operação offline, arte e som.
- `story-map`: história em slides, mapa de fases, progresso salvo e vitória.
- `beach-level`: praia, resgate de caranguejos e desafio dos lenhadores em dois níveis.
- `abyss-level`: plataformas com contas sobre um abismo.
- `river-level`: canoa programada com blocos de comando.
- `stairs-level`: escadas montadas com blocos de encaixe até a Cidade do Ouro.

### Modified Capabilities

Nenhuma.

## Impact

- Código novo somente em `phaser/`. `README.md` e `AGENTS.md` da raiz recebem documentação.
- Dependência de runtime: Phaser 4.3.0 (MIT), arquivo local.
- Dependência de desenvolvimento: `@playwright/test` 1.66.1.
