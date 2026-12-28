> **Decidido sem consulta.** Medidas em pixels lógicos (854x480). Contrato técnico em design.md.

## Fluxo de Navegação

```mermaid
graph TD
    Boot --> Menu
    Menu -->|Jogar, primeira vez| Story
    Menu -->|Jogar| WorldMap
    Menu --> Help
    Menu --> Settings
    Story --> WorldMap
    WorldMap --> Beach
    WorldMap --> Abyss
    WorldMap --> River
    WorldMap --> Stairs
    Beach -->|desafio| Woodcutters
    Woodcutters --> Beach
    Beach --> Story
    Abyss --> Story
    River --> Story
    Stairs --> Story
    Story -->|final| Victory
    Victory --> WorldMap
    Beach -.-> Pause
    Pause -.-> Settings
```

## Princípios

- Colorido e organizado: um foco por tela e no máximo 4 botões principais.
- Botões de no mínimo 56x56, cantos redondos, contorno escuro e sombra.
- Texto mínimo de 18 px. Contas com 28 px ou mais.
- Certo e errado usam ícone e forma, nunca só cor.
- Estados de servidor não existem. Não há loading perceptível.

## Telas

### Menu
**Use Cases atendidos:** UC-01
```
+--------------------------------------------------+
| céu, morros, palmeiras e ondas animadas     [⚙]  |
|            AVENTURAS NO BRASIL                   |
|      Cirilo acena          [   JOGAR   ]         |
|      no convés             [   AJUDA   ]         |
+--------------------------------------------------+
```
- **Estados:** com progresso, o botão mostra "CONTINUAR".

### Story
**Use Cases atendidos:** UC-01, UC-06
```
+--------------------------------------------------+
| ilustração com zoom ou pan            [Pular >>] |
| +----------------------------------------------+ |
| | texto do slide                      ● ○ ○  > | |
+--------------------------------------------------+
```

### WorldMap
**Use Cases atendidos:** UC-01
```
+--------------------------------------------------+
| [<]        Mapa da Tainá             ★ 5/12  [⚙] |
|   (1)····(2)                                     |
|             ····(3)                              |
|  Cirilo sobre o ponto   ····(4)  cidade dourada  |
|  [ Praia da Chegada ★★☆         ( ENTRAR ) ]     |
+--------------------------------------------------+
```
- **Estados do ponto:** bloqueado (cadeado), aberto (pulsa), concluído (bandeira e estrelas).

### Beach
**Use Cases atendidos:** UC-02, UC-03
```
+--------------------------------------------------+
| 💡💡💡      Resgate os caranguejos 3/6        [II]|
|   pássaros         palmeiras                     |
|  barco  Cirilo →   caranguejo     caixote        |
| [←][→]                                    [PULO] |
+--------------------------------------------------+
```

### Woodcutters
**Use Cases atendidos:** UC-03
```
+--------------------------------------------------+
| Ache as contas que dão 7     Acertos 1 Erros 0   |
| Curupira  [3+4] [2+6] [9−2]     nível 1: 3x2     |
|           [5+1] [6+1] [8−3]     nível 2: 4x2     |
| nível 2:  Contador 5   Conferências 4  [CONFERIR]|
+--------------------------------------------------+
```
- **Estados do cartão:** normal, foco, escolhido, certo (muda plantada), errado (balança).

### Abyss
**Use Cases atendidos:** UC-04
```
+--------------------------------------------------+
| 💡💡💡         Travessia 3/10                 [II]|
|                [ 5 ]                             |
|  ilha  Cirilo          ilha                      |
|                [ 4 ]                             |
| [←][→]        [  2 + 3 = ?  ]             [PULO] |
+--------------------------------------------------+
```

### River
**Use Cases atendidos:** UC-05
```
+--------------------------------------------------+
| 💡💡💡        Rio 2/4                          [II]|
| +-- grade 7x5 --------+  Blocos: [↑][↶][↷][3x]   |
| | canoa  flor  pedra  |  Programa (n/limite)     |
| |              Iara   |  [↑][↑][↶][ ][ ][ ]      |
| +---------------------+  [Limpar][Dica][ REMAR ] |
+--------------------------------------------------+
```

### Stairs
**Use Cases atendidos:** UC-06
```
+--------------------------------------------------+
| 💡💡💡  Faltam 10 blocos    Escada 2/3        [II]|
|   silhueta da escada      bandeja de peças       |
|   (células de 40)         cada peça mostra seu nº|
|   Boitatá ilumina         [Girar][Dica][Limpar]  |
+--------------------------------------------------+
```

### Pause, Settings e Help
**Use Cases atendidos:** UC-01, UC-02
- Painel central sobre fundo escurecido.
- **Pause:** Continuar, Recomeçar, Configurações, Mapa.
- **Settings:** Música, Sons, Apagar progresso (com confirmação), Voltar.
- **Help:** controles e as quatro ideias do jogo em ícones, com Voltar.

### Victory
**Use Cases atendidos:** UC-06
- Cidade dourada, personagens reunidos, confete, total de estrelas, Jogar de novo e Mapa.
