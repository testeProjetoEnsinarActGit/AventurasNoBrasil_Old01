## ADDED Requirements

### Requirement: Plataformas com contas
A fase SHALL mostrar uma conta no rodapé e duas plataformas com resultados, das quais só a certa sustenta o jogador.

#### Scenario: Plataforma certa
- **WHEN** Cirilo pousa na plataforma com o resultado certo
- **THEN** ela fica firme e o caminho continua

#### Scenario: Plataforma errada
- **WHEN** Cirilo pousa na plataforma errada
- **THEN** ela treme e cai, o redemoinho devolve Cirilo à última ilha e uma lâmpada se apaga

### Requirement: Dificuldade crescente
A fase SHALL ter 10 travessias com contas progressivamente mais difíceis.

#### Scenario: Progressão
- **WHEN** o jogador passa da travessia 3 para a 4
- **THEN** as contas usam a dificuldade seguinte

### Requirement: Travessias alcançáveis
Toda plataforma MUST ser alcançável com o pulo padrão, e nenhuma travessia SHALL permitir saltar as opções.

#### Scenario: Geometria válida
- **WHEN** o teste calcula o alcance do pulo para todas as travessias
- **THEN** cada opção é alcançável e a ilha seguinte não é alcançável em um pulo direto

### Requirement: Travessura do Saci
O Saci SHALL trocar os números das plataformas em algumas travessias, com aviso e somente enquanto Cirilo está na ilha.

#### Scenario: Troca avisada
- **WHEN** Cirilo chega a uma ilha com troca
- **THEN** o Saci avisa, os números trocam uma vez e ficam fixos antes do pulo
