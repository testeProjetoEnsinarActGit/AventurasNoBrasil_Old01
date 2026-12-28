## ADDED Requirements

### Requirement: Caminhada na praia
A fase SHALL permitir andar e pular do barco até o Curupira, com câmera suave, ondas e camadas de fundo.

#### Scenario: Início
- **WHEN** a fase começa
- **THEN** Cirilo está ao lado do barco e pergunta onde fica a vila

### Requirement: Resgate dos caranguejos
O jogo SHALL indicar que os caranguejos devem ser recolhidos e SHALL exigir pelo menos 6 dos 8 para iniciar o desafio.

#### Scenario: Faltam caranguejos
- **WHEN** Cirilo chega ao Curupira com 4 caranguejos
- **THEN** o Curupira informa que faltam 2 e o desafio não abre

### Requirement: Pássaros brincalhões
Pássaros ao fundo SHALL soltar cocô como humor, sem tirar lâmpada.

#### Scenario: Acerto no chapéu
- **WHEN** um cocô atinge Cirilo
- **THEN** o jogo mostra a sujeira e uma fala engraçada, sem punição

### Requirement: Lenhadores nível 1
O desafio SHALL mostrar 6 lenhadores com contas e um resultado pedido, somar acertos e erros e limitar os erros a 3 por rodada.

#### Scenario: Todos os certos encontrados
- **WHEN** o jogador toca nos 3 lenhadores cuja conta dá o resultado
- **THEN** eles trocam o machado por mudas e o nível 2 abre

#### Scenario: Limite de erros
- **WHEN** o jogador erra 3 vezes na rodada
- **THEN** uma rodada nova começa com um lenhador certo já indicado

### Requirement: Lenhadores nível 2
O desafio SHALL mostrar 8 lenhadores com conta e sacola de valor positivo ou negativo. O jogador SHALL escolher só contas certas cujas sacolas levem o contador a zero, em até 4 conferências.

#### Scenario: Contador em zero
- **WHEN** o contador começa em 5 e o jogador confere dois lenhadores certos com sacolas −3 e −2
- **THEN** o contador chega a 0 e a fase termina

#### Scenario: Contas certas com contador diferente de zero
- **WHEN** o jogador confere só contas certas e o contador termina em +2
- **THEN** o jogo informa o valor final, gasta uma conferência e mantém a seleção
