import { MAX_SEED } from "../core/rng";

/** Lê `--seed 123` ou `--seed=123`. Devolve undefined se não foi passada e lança erro se for inválida. */
export function parseSeed(argv: readonly string[]): number | undefined {
    const index = argv.findIndex((arg) => arg === "--seed" || arg.startsWith("--seed="));
    if (index === -1) return undefined;
    const text = argv[index] === "--seed" ? argv[index + 1] : argv[index].slice("--seed=".length);
    const seed = Number(text);
    if (!text || !/^\d+$/.test(text) || seed > MAX_SEED) {
        throw new Error(`--seed precisa ser um número inteiro de 0 a ${MAX_SEED}.`);
    }
    return seed;
}
