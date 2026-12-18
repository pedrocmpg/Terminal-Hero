import { MAP_HEIGHT, MAP_WIDTH, PATH, type Point } from "./map";

export const DEFAULT_TICK_MS = 500;

export interface TdSnapshot {
    width: number;
    height: number;
    path: readonly Point[];
    enemy: { pathIndex: number; position: Point };
    tick: number;
    paused: boolean;
    reachedBase: boolean;
}

type Listener = (snapshot: TdSnapshot) => void;

export class TdEngine {
    private readonly tickMs: number;
    private pathIndex = 0;
    private tickCount = 0;
    private paused = false;
    private intervalHandle: ReturnType<typeof setInterval> | null = null;
    private listeners = new Set<Listener>();

    constructor({ tickMs = DEFAULT_TICK_MS }: { tickMs?: number } = {}) {
        this.tickMs = tickMs;
    }

    subscribe(listener: Listener): () => void {
        this.listeners.add(listener);
        listener(this.getSnapshot());
        return () => {
            this.listeners.delete(listener);
        };
    }

    getSnapshot(): TdSnapshot {
        return {
            width: MAP_WIDTH,
            height: MAP_HEIGHT,
            path: PATH,
            enemy: { pathIndex: this.pathIndex, position: PATH[this.pathIndex] },
            tick: this.tickCount,
            paused: this.paused,
            reachedBase: this.reachedBase(),
        };
    }

    start(): void {
        if (this.intervalHandle) return;
        this.intervalHandle = setInterval(() => this.tick(), this.tickMs);
    }

    stop(): void {
        if (this.intervalHandle) {
            clearInterval(this.intervalHandle);
            this.intervalHandle = null;
        }
    }

    togglePause(): void {
        this.paused = !this.paused;
        this.notify();
    }

    /** Avança um passo. Não faz nada se pausado ou se o inimigo já chegou à base. */
    tick(): void {
        if (this.paused || this.reachedBase()) return;
        this.tickCount += 1;
        this.pathIndex += 1;
        this.notify();
    }

    private reachedBase(): boolean {
        return this.pathIndex === PATH.length - 1;
    }

    private notify(): void {
        const snapshot = this.getSnapshot();
        for (const listener of this.listeners) {
            listener(snapshot);
        }
    }
}
