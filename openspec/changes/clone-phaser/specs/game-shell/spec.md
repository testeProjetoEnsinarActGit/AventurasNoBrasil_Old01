## ADDED Requirements

### Requirement: Execução leve e offline
O jogo SHALL rodar a partir de um servidor de arquivos estáticos, sem build e sem requisição a outra origem.

#### Scenario: Abertura sem internet
- **WHEN** o jogador abre `phaser/index.html` por um servidor local
- **THEN** o menu aparece e nenhuma requisição sai da origem local

### Requirement: Escala e resolução
O jogo SHALL manter a área lógica de 854x480 em paisagem e SHALL ajustar o canvas à janela sem distorção.

#### Scenario: Janela com outra proporção
- **WHEN** a janela mede 1280x900
- **THEN** o canvas mantém a proporção 854:480 e fica centralizado

#### Scenario: Celular em retrato
- **WHEN** um aparelho de toque está em retrato
- **THEN** a página pede para girar o aparelho

### Requirement: Controles por teclado e toque
O jogo SHALL aceitar setas, WASD, espaço e Enter no teclado e botões de pelo menos 56x56 px lógicos no toque.

#### Scenario: Movimento por teclado
- **WHEN** o jogador segura a seta para a direita em uma fase de plataforma
- **THEN** Cirilo anda para a direita

#### Scenario: Movimento por toque
- **WHEN** o jogador segura o botão direito e toca no botão de pulo
- **THEN** Cirilo anda e pula ao mesmo tempo

### Requirement: Menu, ajuda e configurações
O menu SHALL oferecer jogar, ajuda e configurações com botões grandes. As configurações SHALL ligar e desligar música e sons e permitir apagar o progresso com confirmação.

#### Scenario: Desligar a música
- **WHEN** o jogador desliga a música e recarrega a página
- **THEN** a música continua desligada

### Requirement: Pausa
Toda fase SHALL poder ser pausada e SHALL oferecer continuar, recomeçar, configurações e voltar ao mapa.

#### Scenario: Pausar e continuar
- **WHEN** o jogador pausa e depois continua
- **THEN** a fase retoma no mesmo estado

### Requirement: Arte e som próprios
O jogo MUST gerar toda arte e todo som por código e MUST NOT usar imagem ou som do repositório original.

#### Scenario: Sem arquivo de mídia
- **WHEN** se lista o conteúdo de `phaser/` sem `node_modules`
- **THEN** não existe arquivo de imagem nem de áudio

### Requirement: Encorajamento sem derrota definitiva
O jogo SHALL representar vida como lâmpadas de ideia e SHALL devolver o jogador ao último ponto seguro com uma dica quando elas acabam.

#### Scenario: Lâmpadas acabam
- **WHEN** o jogador perde a última lâmpada
- **THEN** o jogo mostra incentivo e dica, recarrega as lâmpadas e permite nova tentativa
