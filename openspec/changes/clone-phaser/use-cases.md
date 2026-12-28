> **Decidido sem consulta.** Todos os casos são `Frontend only`. O ator é sempre a criança.

## UC-01: Iniciar e navegar

**Ator:** Criança
**Tipo:** `Frontend only`
**Pré-condição:** página aberta.

### Fluxo Principal
1. O menu aparece.
2. A criança toca em Jogar.
3. A introdução passa e o mapa abre.
4. A criança escolhe a Praia.

### Fluxos Alternativos
- **2a.** Introdução já vista → o mapa abre direto.
- **4a.** Fase bloqueada → o mapa explica e não abre.
- **1a.** Save inválido → progresso padrão.

### Cenários de Teste — Frontend Unit
- **Given** um texto corrompido no save **When** o jogo carrega **Then** retorna o save padrão.
- **Given** 3 estrelas salvas **When** a fase termina com 1 **Then** permanecem 3.

### Cenários de Teste — Frontend E2E
- **Given** um save vazio **When** a criança joga e pula a história **Then** o mapa aparece com só a Praia aberta.
- **Given** a música desligada **When** a página recarrega **Then** a música continua desligada.

---

## UC-02: Pausar

**Ator:** Criança
**Tipo:** `Frontend only`
**Pré-condição:** fase em andamento.

### Fluxo Principal
1. A criança toca em pausa ou tecla P/Esc.
2. A fase congela.
3. A criança continua.

### Fluxos Alternativos
- **3a.** Recomeçar → a fase inicia do zero.
- **3b.** Mapa → volta ao mapa sem perder progresso salvo.

### Cenários de Teste — Frontend Unit
- **Given** um evento de pausa **When** o estado muda **Then** o save não muda.

### Cenários de Teste — Frontend E2E
- **Given** a Praia aberta **When** pausa e continua **Then** a posição de Cirilo é a mesma.

---

## UC-03: Resgatar caranguejos e vencer os lenhadores

**Ator:** Criança
**Tipo:** `Frontend only`
**Pré-condição:** Praia aberta.

### Fluxo Principal
1. Cirilo caminha e recolhe 6 ou mais caranguejos.
2. O Curupira propõe o desafio.
3. A criança acha as 3 contas certas (nível 1).
4. A criança escolhe contas certas que zeram o contador (nível 2).
5. A fase termina com estrelas.

### Fluxos Alternativos
- **2a.** Menos de 6 caranguejos → o Curupira informa quantos faltam.
- **3a.** 3 erros → rodada nova com dica.
- **4a.** 4 conferências sem zerar → rodada nova com dica.

### Cenários de Teste — Frontend Unit
- **Given** 500 sementes **When** gera os níveis **Then** toda rodada tem solução e a contagem exata de contas certas.
- **Given** contador 5 e sacolas −3 e −2 **When** confere **Then** o resultado é `solved`.

### Cenários de Teste — Frontend E2E
- **Given** a Praia com 6 caranguejos **When** resolve os dois níveis **Then** o Abismo fica disponível.

---

## UC-04: Atravessar o abismo

**Ator:** Criança
**Tipo:** `Frontend only`
**Pré-condição:** Praia concluída.

### Fluxo Principal
1. A criança lê a conta.
2. Cirilo pula na plataforma certa.
3. Repete até a última ilha.

### Fluxos Alternativos
- **2a.** Plataforma errada → queda, redemoinho, lâmpada apagada e dica.
- **2b.** Queda no vazio → mesma volta, sem apagar lâmpada.

### Cenários de Teste — Frontend Unit
- **Given** o plano de 10 travessias **When** calcula o alcance **Then** tudo é alcançável e nada pode ser saltado.

### Cenários de Teste — Frontend E2E
- **Given** a primeira travessia **When** pula na errada **Then** perde uma lâmpada e volta à ilha.
- **Given** a fase **When** acerta as 10 **Then** o Rio fica disponível.

---

## UC-05: Programar a canoa

**Ator:** Criança
**Tipo:** `Frontend only`
**Pré-condição:** Abismo concluído.

### Fluxo Principal
1. A criança monta os blocos.
2. Toca em Remar.
3. A canoa chega à Iara com as flores.

### Fluxos Alternativos
- **3a.** Batida ou parada fora do alvo → a canoa volta e o programa permanece.

### Cenários de Teste — Frontend Unit
- **Given** os 4 puzzles **When** o solver roda **Then** os custos mínimos são 3, 4, 9 e 10.

### Cenários de Teste — Frontend E2E
- **Given** a fase **When** monta as 4 soluções **Then** a Escadaria fica disponível.

---

## UC-06: Montar as escadas e chegar à cidade

**Ator:** Criança
**Tipo:** `Frontend only`
**Pré-condição:** Rio concluído.

### Fluxo Principal
1. A criança arrasta e gira as peças.
2. A escada fica completa.
3. Após 3 escadas, o portão abre.
4. O final e a vitória aparecem.

### Fluxos Alternativos
- **1a.** Encaixe inválido → a peça volta à bandeja.

### Cenários de Teste — Frontend Unit
- **Given** os 3 puzzles **When** o solver roda **Then** cada um tem pelo menos uma solução.

### Cenários de Teste — Frontend E2E
- **Given** a fase **When** encaixa as peças da solução **Then** a tela de vitória aparece.
