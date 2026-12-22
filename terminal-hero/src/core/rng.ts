export const MAX_SEED = 999_999;

/** PRNG determinístico (mulberry32): a mesma seed produz sempre a mesma sequência em [0, 1). */
export function createRng(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Combina a seed da partida com o número da onda, para cada onda ter sua própria sequência. */
export function mixSeed(seed: number, salt: number): number {
    return (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35)) >>> 0;
}

/** Seed da próxima partida, sempre diferente da atual. */
export function nextSeed(seed: number): number {
    const next = Math.floor(createRng(mixSeed(seed, 0))() * (MAX_SEED + 1));
    return next === seed ? (next + 1) % (MAX_SEED + 1) : next;
}
