## ADDED Requirements

### Requirement: Montar a escada
A fase SHALL permitir arrastar peças de blocos para preencher exatamente a silhueta de uma escada.

#### Scenario: Escada completa
- **WHEN** todas as células da silhueta estão preenchidas
- **THEN** a escada brilha e Cirilo sobe

#### Scenario: Encaixe inválido
- **WHEN** a peça fica fora da silhueta ou sobre outra peça
- **THEN** ela volta à bandeja sem punição

### Requirement: Contagem de blocos
A fase SHALL mostrar quantos blocos faltam e o tamanho de cada peça, com peças que não são necessárias.

#### Scenario: Peça sobrando
- **WHEN** a escada pede 10 blocos e as peças somam 14
- **THEN** o jogador completa a escada sem usar a peça de 4 blocos sobrando

### Requirement: Rotação
A partir do segundo puzzle, o jogador SHALL poder girar as peças por toque ou teclado.

#### Scenario: Girar peça
- **WHEN** o jogador toca em uma peça sem arrastar
- **THEN** a peça gira 90 graus

### Requirement: Entrada na Cidade do Ouro
A fase SHALL ter 3 puzzles solúveis e SHALL abrir o portão da cidade após o último.

#### Scenario: Portão aberto
- **WHEN** o terceiro puzzle termina
- **THEN** o Boitatá ilumina o portão e a fase é concluída
