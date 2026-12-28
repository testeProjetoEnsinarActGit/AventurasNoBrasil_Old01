## ADDED Requirements

### Requirement: Programar a canoa
A fase SHALL permitir montar uma sequência com os blocos frente, virar à esquerda, virar à direita e repetir 3 vezes, e executar a sequência.

#### Scenario: Programa correto
- **WHEN** o programa leva a canoa à Iara com todas as flores recolhidas
- **THEN** o puzzle é concluído

#### Scenario: Batida
- **WHEN** a canoa encontra uma pedra ou a borda
- **THEN** ela balança e volta ao início, o bloco culpado fica destacado e o programa é mantido

### Requirement: Quatro puzzles solúveis
A fase SHALL ter 4 puzzles crescentes, todos solúveis dentro do limite de blocos.

#### Scenario: Repetição necessária
- **WHEN** o solver procura solução dos puzzles 3 e 4 sem o bloco de repetição
- **THEN** nenhuma solução cabe no limite de blocos

### Requirement: Edição do programa
O jogador SHALL poder remover um bloco, limpar tudo e pedir dica.

#### Scenario: Remover bloco
- **WHEN** o jogador toca em um bloco do programa
- **THEN** o bloco sai e os seguintes ocupam o lugar
