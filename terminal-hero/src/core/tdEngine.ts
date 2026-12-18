import { DEFAULT_CONFIG, type GameConfig } from "./config";
import { MAP_HEIGHT, MAP_WIDTH, PATH, type Point } from "./map";
import { checkTile, pickTarget, type Enemy, type PlacementError, type Tower } from "./rules";

export type Outcome = "playing" | "victory" | "defeat";

export interface TdSnapshot {
    width: number;
    height: number;
    path: readonly Point[];
    enemies: (Enemy & { position: Point })[];
    towers: Tower[];
    towerRange: number;
    money: number;
    baseHp: number;
    maxBaseHp: number;
    wave: { number: number; total: number; remaining: number };
    tick: number;
    paused: boolean;
    outcome: Outcome;
}

export type PlaceResult = { ok: true } | { ok: false; reason: PlacementError };

type Listener = (snapshot: TdSnapshot) => void;

export class TdEngine {
    private readonly config: GameConfig;
    private enemies: Enemy[] = [];
    private towers: Tower[] = [];
    private money = 0;
    private baseHp = 0;
    private spawned = 0;
    private tickCount = 0;
    private paused = false;
    private outcome: Outcome = "playing";
    private intervalHandle: ReturnType<typeof setInterval> | null = null;
    private listeners = new Set<Listener>();

    constructor(config: Partial<GameConfig> = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
        this.resetState();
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
            enemies: this.enemies.map((e) => ({ ...e, position: PATH[e.pathIndex] })),
            towers: this.towers.map((t) => ({ ...t })),
            towerRange: this.config.towerRange,
            money: this.money,
            baseHp: this.baseHp,
            maxBaseHp: this.config.baseHp,
            wave: {
                number: 1,
                total: this.config.waveSize,
                remaining: this.config.waveSize - this.spawned + this.enemies.length,
            },
            tick: this.tickCount,
            paused: this.paused,
            outcome: this.outcome,
        };
    }

    start(): void {
        if (this.intervalHandle) return;
        this.intervalHandle = setInterval(() => this.tick(), this.config.tickMs);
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

    restart(): void {
        this.resetState();
        this.notify();
    }

    /** Permitido com o jogo pausado: é uma ação do jogador, não passagem de tempo. */
    placeTower(x: number, y: number): PlaceResult {
        if (this.outcome !== "playing") return { ok: false, reason: "partida encerrada" };
        const tileError = checkTile({ x, y }, this.towers);
        if (tileError) return { ok: false, reason: tileError };
        if (this.money < this.config.towerCost) return { ok: false, reason: "sem dinheiro" };

        this.money -= this.config.towerCost;
        this.towers.push({ x, y, cooldown: 0 });
        this.notify();
        return { ok: true };
    }

    /** Ordem de cada passo: inimigos andam, surge o próximo, torres disparam, resultado é avaliado. */
    tick(): void {
        if (this.paused || this.outcome !== "playing") return;
        this.tickCount += 1;
        this.moveEnemies();
        this.spawnEnemy();
        this.fireTowers();

        if (this.baseHp <= 0) this.outcome = "defeat";
        else if (this.spawned === this.config.waveSize && this.enemies.length === 0) this.outcome = "victory";
        this.notify();
    }

    private resetState(): void {
        this.enemies = [];
        this.towers = [];
        this.money = this.config.startingMoney;
        this.baseHp = this.config.baseHp;
        this.spawned = 0;
        this.tickCount = 0;
        this.paused = false;
        this.outcome = "playing";
    }

    private moveEnemies(): void {
        for (const enemy of this.enemies) enemy.pathIndex += 1;
        const arrived = this.enemies.filter((e) => e.pathIndex >= PATH.length - 1).length;
        this.baseHp = Math.max(0, this.baseHp - arrived);
        this.enemies = this.enemies.filter((e) => e.pathIndex < PATH.length - 1);
    }

    /** O primeiro surge no tick 1, os demais a cada `spawnInterval` ticks. */
    private spawnEnemy(): void {
        if (this.spawned >= this.config.waveSize) return;
        if ((this.tickCount - 1) % this.config.spawnInterval !== 0) return;
        this.spawned += 1;
        this.enemies.push({ id: this.spawned, pathIndex: 0, hp: this.config.enemyHp });
    }

    private fireTowers(): void {
        for (const tower of this.towers) {
            if (tower.cooldown > 0) tower.cooldown -= 1;
            if (tower.cooldown > 0) continue;

            const target = pickTarget(tower, this.enemies, this.config.towerRange);
            if (!target) continue;
            target.hp -= this.config.towerDamage;
            tower.cooldown = this.config.towerFireInterval;
            if (target.hp <= 0) {
                this.enemies = this.enemies.filter((e) => e !== target);
                this.money += this.config.killReward;
            }
        }
    }

    private notify(): void {
        const snapshot = this.getSnapshot();
        for (const listener of this.listeners) {
            listener(snapshot);
        }
    }
}
