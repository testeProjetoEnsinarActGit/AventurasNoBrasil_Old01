## ADDED Requirements

### Requirement: História em slides
O jogo SHALL contar a história em slides com zoom ou pan e texto por cima, e SHALL permitir avançar e pular.

#### Scenario: Primeira partida
- **WHEN** o jogador toca em Jogar pela primeira vez
- **THEN** a introdução aparece antes do mapa

#### Scenario: Pular história
- **WHEN** o jogador toca em Pular
- **THEN** o jogo abre o próximo destino

### Requirement: Mapa de fases
O mapa SHALL mostrar as quatro fases como pontos ligados por trilha, com Cirilo no ponto atual, estrelas ganhas e cadeado nas fases bloqueadas.

#### Scenario: Fase bloqueada
- **WHEN** o jogador toca em uma fase bloqueada
- **THEN** a fase não abre e o mapa explica o motivo

#### Scenario: Desbloqueio
- **WHEN** o jogador conclui uma fase
- **THEN** a fase seguinte fica disponível

### Requirement: Progresso salvo
O jogo SHALL salvar fases, estrelas e configurações em localStorage e SHALL funcionar quando o armazenamento falha ou contém dado inválido.

#### Scenario: Armazenamento corrompido
- **WHEN** o valor salvo não é um JSON válido
- **THEN** o jogo inicia com progresso padrão e sem erro

#### Scenario: Melhor resultado preservado
- **WHEN** o jogador repete uma fase e ganha menos estrelas
- **THEN** o jogo mantém o melhor resultado

### Requirement: Vitória
O jogo SHALL mostrar uma tela de vitória na Cidade do Ouro com total de estrelas após a última fase.

#### Scenario: Fim do jogo
- **WHEN** o jogador conclui a Escadaria do Boitatá
- **THEN** o final da história e a tela de vitória aparecem

### Requirement: Representação respeitosa
O jogo MUST retratar indígenas como parceiros com nome e papel, sem servidão, e MUST NOT conter violência.

#### Scenario: Apresentação de Tainá
- **WHEN** Tainá aparece na história
- **THEN** ela é a navegadora e cartógrafa que decide guiar Cirilo
