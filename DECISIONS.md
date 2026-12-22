# Decisões

Registro do que ficou em aberto nos pedidos e foi decidido durante a implementação.

## Etapa 3 — ondas infinitas

- **Aleatoriedade:** PRNG próprio (mulberry32) em `src/core/rng.ts`. Cada onda tem sua sequência, derivada de `(seed, número da onda)`, então a onda N é a mesma não importa o que o jogador fez. O combate não usa sorteio.
- **Seed:** inteiro de 0 a 999999, curto o bastante para digitar. Sem `--seed`, a UI usa o relógio. Seed inválida encerra com mensagem de erro. `r` usa `nextSeed(seed)`, derivada da atual: uma sessão inteira iniciada com `--seed` é reproduzível.
- **Orçamento:** `baseBudget + n * budgetPerWave`. O gerador sorteia entre os tipos liberados que cabem no saldo até não caber nenhum.
- **Vida por onda:** crescimento composto. O dinheiro cresce de forma linear, então a dificuldade sempre alcança o jogador.
- **Padrões:** `fila` (um a cada 3 ticks) e `rajada` (grupos de 4 com pausa). 50% de chance cada, rajada só a partir da onda 2 para a primeira ser previsível.
- **Intervalo:** há contagem também antes da onda 1. A pausa congela a contagem; a recarga das torres continua durante o intervalo. A onda seguinte só é preparada quando a atual acaba.
- **Bônus:** pago quando não resta inimigo da onda, mesmo que algum tenha chegado à base.
- **Base:** a vida não se recupera entre ondas.
- **"Onda alcançada":** a onda em andamento quando a base caiu. **Recorde:** a onda mais alta que começou na sessão, contando partidas abandonadas com `r`. Fica só na memória.
- **Vitória:** só existe com `maxWaves` finito, usado nos testes. O jogo normal não tem fim.

## Etapa 4 — melhorias e venda

- **Níveis:** cada tipo tem uma tabela explícita por nível (custo, dano, alcance, cadência) em `config.ts`. É mais fácil de balancear do que multiplicadores.
- **Melhorar durante a recarga:** a recarga em curso continua, limitada à cadência do novo nível.
- **Vender:** devolve 60% de tudo o que foi pago na torre, incluindo melhorias, arredondado para baixo. É imediato, sem confirmação.
- **Melhorar e vender com o jogo pausado** é permitido, como colocar. Depois da derrota, não.
- **Seleção:** a torre selecionada é a que está sob o cursor, sem modo de seleção separado.

## Etapa 5 — tipos de torre e de inimigo

- **Três torres:** Pulso (a torre básica das etapas anteriores, que já era rápida e de alcance curto), Marreta (pesada, longa e lenta) e Névoa (controle).
- **Névoa atinge todos no alcance.** Se mirasse só no mais avançado, atrasaria sempre o mesmo inimigo.
- **Lentidão não acumula:** vale a mais forte, com a duração renovada. Evita parar inimigos empilhando Névoas.
- **Casca é o inimigo que "exige outra resposta":** armadura fixa por disparo, com dano mínimo de 1. Muitos tiros fracos quase não a machucam; golpes pesados ou torres melhoradas, sim.
- **Velocidade em centésimos de casa por tick**, em inteiros, para a lentidão ser exata e reproduzível.
- **Todo inimigo que chega tira 1 da base**, qualquer que seja o tipo.
- **Símbolos:** torres são letras (a inicial do nome) e inimigos são sinais, para distinguir mesmo sem cor. O símbolo não muda com o nível; o nível aparece no painel.

## Testes

- **Testes da etapa 2:** todas as asserções foram mantidas. Mudou só a construção: `new TdEngine(...)` virou `classicMatch(...)`, que fixa os valores e a onda única da etapa 2. Sem isso, "vitória após a onda única" não existiria mais e cada ajuste de balanceamento quebraria os testes de regra.
- **`ink-testing-library`** (devDependency): renderiza a UI com terminal simulado e envia teclas. É a biblioteca indicada pelo próprio Ink.
- **`package-lock.json` regenerado:** o `npm install` incremental remove as dependências nativas opcionais do vitest (bug do npm, npm/cli#4828). Reinstalar do zero resolve.

## Simulação e balanceamento

`npm run sim` joga 20 partidas (seeds 1 a 20) com cada estratégia, pela mesma API pública que a UI usa. As estratégias foram escritas antes da calibração e não mudaram depois; só o `config.ts` foi ajustado.

- **ingenua:** gasta tudo em Pulsos encostados no caminho, a partir da entrada, sem melhorar.
- **pesada:** só Marretas bem posicionadas, sem melhorar.
- **melhorias:** só Pulsos bem posicionados, levando cada um ao nível 3 antes do próximo.
- **mista:** alterna Pulso, Marreta e Névoa e, a partir da 4ª torre, melhora todas antes de construir outra.

Resultado final (onda em que a base caiu):

| estratégia | média | mín | máx |
|------------|-------|-----|-----|
| ingenua    |   8.0 |   7 |  10 |
| pesada     |  19.4 |  19 |  20 |
| melhorias  |  18.9 |  18 |  21 |
| mista      |  23.9 |  23 |  25 |

- **Metas:** (a) a ingênua cai entre as ondas 6 e 10; (b) a melhor cai entre 15 e 25; (c) nenhuma cai antes da 3 nem é imbatível (limite de 60 ondas). Valem para cada partida, não só para a média, e estão fixadas em `src/sim/simulate.test.ts`: mudar o balanceamento para fora delas quebra o teste.
- **Contra viciar nas seeds:** a busca usou as seeds 1 a 5. Nas seeds 101 a 120 os valores escolhidos também ficaram dentro das metas (ingênua de 7 a 9, mista de 23 a 25).
- **Teto:** a `mista` com dinheiro infinito cai na onda 37 (seed 1). A vida cresce 18% por onda, de forma composta, e o mapa tem espaço limitado.
- **Um jogador atento pode passar da onda 25:** as metas valem para os robôs, que não planejam nem vendem torres.

### Valores escolhidos e por quê

- **`startingMoney` 150 (era 100):** com 100, as estratégias que juntam dinheiro perdiam já na onda 1. Com 150 dá para abrir com duas torres.
- **`baseBudget` 4 e `budgetPerWave` 2:** a onda 1 tem 6 Errantes. Sem torres ainda se perde na onda 1.
- **`hpGrowthPerWave` 18%:** é o que encerra as partidas. Com 12%, a `pesada` chegava à onda 35.
- **Marreta (dano 20/36/60, custo 90/110/180):** o rascunho, com dano 24, fazia dela a resposta para tudo.
- **Névoa a 60:** barata o bastante para entrar cedo, já que quase não causa dano.
- **Faísca na onda 4; Casca e Bloco na 7:** a Casca com armadura 4 reduz o Pulso de nível 1 a 1 de dano, e é principalmente ela que derruba a estratégia ingênua.
- **Bônus de onda 10 + 4 por onda:** ajuda no começo, mas a maior parte da renda vem dos inimigos mortos.
- **Mantidos da etapa 2:** Pulso nível 1 (50 de custo, 5 de dano, alcance 3, a cada 2 ticks), Errante (20 de vida, $10), base com 5 de vida.

## O que preciso que o Pedro confira jogando

A UI foi testada só com terminal simulado, que verifica o texto, não a aparência.

- **Cursor:** dá para vê-lo bem sobre o chão, o caminho, uma torre e um inimigo? O movimento responde na hora?
- **Alcance destacado:** o fundo azul atrapalha a leitura dos símbolos?
- **Legibilidade:** as cores de `P`, `M`, `N` e de `&`, `*`, `@`, `#` se distinguem no seu tema? `▸`, `→` e as bordas aparecem certo?
- **Tamanho:** a tela usa 78 colunas e cerca de 21 linhas. Cabe na sua janela, sem piscar?
- **Ritmo:** 500ms por tick, 10s antes da onda 1 e 8s entre ondas. Está lento ou apressado? O Bloco (metade da velocidade) arrasta o fim da onda?
- **Inimigos empilhados:** quando dois ocupam a mesma casa, só um aparece. Confunde?
- **Falta de vida visível:** os inimigos não mostram vida nem lentidão. Faz falta?
- **Tecla `v`:** vende na hora, sem confirmar. Aconteceu de vender sem querer? O mesmo vale para `r`, que abandona a partida.
- **Dificuldade:** em que onda você cai nas primeiras partidas? E depois de pegar o jeito?
