# Terminal Hero

Tower defense em ASCII para o terminal, feito com TypeScript e [Ink](https://github.com/vadimdemedes/ink). Em desenvolvimento inicial: as ondas de inimigos não têm fim e ficam cada vez mais fortes. Aguente o máximo que puder.

## Como rodar

```bash
cd terminal-hero
npm install
npm run play
npm run play -- --seed 42   # repete uma partida (0 a 999999)
```

| Tecla  | Ação                        |
|--------|-----------------------------|
| setas  | mover o cursor              |
| 1 a 3  | escolher o tipo de torre    |
| enter  | colocar torre               |
| u      | melhorar a torre no cursor  |
| v      | vender a torre no cursor    |
| espaço | pausar / retomar            |
| r      | nova partida, com outra seed |
| q      | sair                        |

Mapa: `>` entrada, `B` base.

| Torre       | Papel                                        |
|-------------|----------------------------------------------|
| `P` Pulso   | tiro rápido, alcance curto                   |
| `M` Marreta | golpe pesado e lento, alcance longo          |
| `N` Névoa   | atrasa todos os inimigos no alcance          |

| Inimigo     | Característica                               |
|-------------|----------------------------------------------|
| `&` Errante | básico                                       |
| `*` Faísca  | anda duas casas por vez, pouca vida          |
| `@` Casca   | armadura que desconta de cada disparo        |
| `#` Bloco   | lento, muita vida                            |

Com o cursor sobre uma torre, o alcance fica destacado e um painel mostra os atributos, o próximo nível (até 3) e o valor de venda.

A vida da base não se recupera entre as ondas. O recorde vale só enquanto o jogo está aberto.

As decisões de projeto estão em [DECISIONS.md](DECISIONS.md). Os valores de balanceamento ficam em `terminal-hero/src/core/config.ts`.

## Testes e verificações

```bash
npm test
npm run typecheck
npm run lint   # cobre apenas arquivos .js
npm run sim    # robôs jogam e mostram a onda alcançada por estratégia
```

## Estrutura

- `src/core` — lógica pura do jogo (sem Ink, React ou fs)
- `src/sim` — robôs que jogam para calibrar o balanceamento
- `src/ui` — interface Ink
- `src/persistence` — leitura e escrita de arquivo de save (ainda não usado)
