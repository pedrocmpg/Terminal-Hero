# Terminal Hero

Tower defense em ASCII para o terminal, feito com TypeScript e [Ink](https://github.com/vadimdemedes/ink). Em desenvolvimento inicial: por enquanto há um mapa com caminho fixo e um invasor que anda da entrada até a base.

## Como rodar

```bash
cd terminal-hero
npm install
npm run play
```

| Tecla  | Ação             |
|--------|------------------|
| espaço | pausar / retomar |
| q      | sair             |

Mapa: `>` entrada, `B` base, `&` invasor.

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
