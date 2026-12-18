# Terminal Hero

Tower defense em ASCII para o terminal, feito com TypeScript e [Ink](https://github.com/vadimdemedes/ink). Em desenvolvimento inicial: há uma onda de inimigos e um tipo de torre. Impeça que os invasores derrubem a base.

## Como rodar

```bash
cd terminal-hero
npm install
npm run play
```

| Tecla  | Ação                        |
|--------|-----------------------------|
| setas  | mover o cursor              |
| enter  | colocar torre               |
| espaço | pausar / retomar            |
| r      | reiniciar                   |
| q      | sair                        |

Mapa: `>` entrada, `B` base, `&` inimigo, `T` torre. Com o cursor sobre uma torre, o alcance fica destacado.

Os valores de balanceamento ficam em `terminal-hero/src/core/config.ts`.

## Testes e verificações

```bash
npm test
npm run typecheck
npm run lint   # cobre apenas arquivos .js
```

## Estrutura

- `src/core` — lógica pura do jogo (sem Ink, React ou fs)
- `src/ui` — interface Ink
- `src/persistence` — leitura e escrita de arquivo de save (ainda não usado)
