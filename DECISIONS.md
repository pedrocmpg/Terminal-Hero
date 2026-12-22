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
