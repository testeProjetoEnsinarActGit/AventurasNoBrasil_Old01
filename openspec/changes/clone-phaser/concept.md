> **Decidido sem consulta.** O usuário autorizou execução sem pausas. As seções 1 a 4 não passaram por aprovação interativa.

## Visão

**Problema:** o projeto Unity de 2015 tem ideias boas, mas só três scripts. Nenhum desafio educativo existe no código, e o editor é obsoleto.
**Solução:** um jogo curto e completo em Phaser 4 e JavaScript puro, que roda no navegador e offline.
**Usuários-alvo:** crianças de 7 a 11 anos, em celular (paisagem) ou computador.

## Mapa Funcional

```mermaid
mindmap
  root((Aventuras no Brasil))
    Casca
      Menu
      Configurações
      Ajuda
      Pausa
    Jornada
      História em slides
      Mapa da Tainá
      Progresso salvo
    Fases
      Praia da Chegada
        Resgate de caranguejos
        Desafio dos lenhadores
      Abismo do Saci
        Plataformas com contas
      Rio da Iara
        Blocos de comando
      Escadaria do Boitatá
        Blocos de encaixe
        Cidade do Ouro
    Apoio
      Arte gerada por código
      Som sintetizado
```

## Jornadas de Usuário

```mermaid
flowchart TD
    A([Criança]) --> B[Menu]
    B --> C[História]
    C --> D[Mapa]
    D --> E[Fase]
    E --> F{Resolveu?}
    F -->|Não| G[Dica e nova tentativa]
    G --> E
    F -->|Sim| H[Estrelas e próximo trecho da história]
    H --> I{Última fase?}
    I -->|Não| D
    I -->|Sim| J([Vitória na Cidade do Ouro])
```

## Arquitetura Macro

```mermaid
graph LR
    U([Criança]) --> S[Cenas Phaser]
    S --> L[Lógica pura]
    S --> A[Arte por código]
    S --> W[WebAudio]
    S --> P[(localStorage)]
```

## Funcionalidades por Área

| Funcionalidade | Ator | Prioridade | Complexidade |
|---|---|---|---|
| Menu, mapa, história, vitória | Criança | Alta | M |
| Praia e lenhadores | Criança | Alta | G |
| Abismo do Saci | Criança | Alta | M |
| Rio da Iara | Criança | Alta | M |
| Escadaria do Boitatá | Criança | Alta | M |
| Pausa, ajuda, configurações | Criança | Alta | P |
| Música e efeitos | Criança | Média | M |

## Viabilidade

- [x] A solução resolve o problema declarado
- [x] Não duplica funcionalidade existente
- [x] Stack definida e testada em spike (design.md §2)
- [x] Escopo delimitado em quatro fases
- [x] Esforço aceitável: grupos paralelos com arquivos disjuntos

## Riscos Iniciais

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Arte por código fica pobre | Média | Alto | Dois grupos só de arte e um grupo de polimento com captura de tela |
| Agentes paralelos divergem | Média | Alto | Contrato em design.md, stubs e placeholders na fundação |
| Criança trava em um puzzle | Média | Médio | Dicas progressivas e nenhuma derrota definitiva |

## Fora de Escopo

- Docker, TypeScript, bundler, Unity e extração das cenas binárias.
- Imagens e sons do repositório original.
- Compras, contas de usuário, ranking e servidor.
- Alteração dos arquivos Unity existentes.
