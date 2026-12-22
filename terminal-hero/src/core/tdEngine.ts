import { DEFAULT_CONFIG, type EnemyType, type GameConfig, type TowerLevel, type TowerType } from "./config";
import { MAP_HEIGHT, MAP_WIDTH, PATH, type Point } from "./map";
import {
    applySlow,
    checkTile,
    damageAfterArmor,
    distance,
    pickTarget,
    sellValue,
    type Enemy,
    type PlacementError,
    type SellError,
    type Tower,
    type UpgradeError,
} from "./rules";
import { enemyHp, generateWave, waveBonus, type SpawnPattern, type Wave } from "./waves";

/** "victory" só existe em partidas com `maxWaves` finito. */
export type Outcome = "playing" | "victory" | "defeat";

export interface TowerView extends Tower {
    name: string;
    maxLevel: number;
    stats: TowerLevel;
    /** Próximo nível, ou null no máximo. */
    next: TowerLevel | null;
    sellValue: number;
}

export interface TdSnapshot {
    width: number;
    height: number;
    path: readonly Point[];
    enemies: (Enemy & { position: Point })[];
    towers: TowerView[];
    /** Tipos de torre à venda. */
    shop: GameConfig["towers"];
    money: number;
    baseHp: number;
    maxBaseHp: number;
    seed: number;
    /** No intervalo, descreve a próxima onda. */
    wave: {
        number: number;
        total: number;
        remaining: number;
        pattern: SpawnPattern;
        composition: Partial<Record<EnemyType, number>>;
        bonus: number;
    };
    phase: "intermission" | "wave";
    /** Ticks que faltam para a onda começar (0 durante a onda). */
    countdown: number;
    /** Onda mais alta iniciada na sessão, incluindo a partida atual. */
    bestWave: number;
    tick: number;
    tickMs: number;
    paused: boolean;
    outcome: Outcome;
}

export type ActionResult<Reason> = { ok: true } | { ok: false; reason: Reason };

type Listener = (snapshot: TdSnapshot) => void;

export class TdEngine {
    private readonly config: GameConfig;
    private enemies: Enemy[] = [];
    private towers: Tower[] = [];
    private money = 0;
    private baseHp = 0;
    private seed: number;
    private wave!: Wave;
    private waveTick = 0;
    private countdown = 0;
    private bestWave = 0;
    private spawned = 0;
    private nextEnemyId = 1;
    private tickCount = 0;
    private paused = false;
    private outcome: Outcome = "playing";
    private intervalHandle: ReturnType<typeof setInterval> | null = null;
    private listeners = new Set<Listener>();

    /** `config` substitui campos inteiros de primeiro nível (sem mesclar objetos aninhados). */
    constructor(config: Partial<GameConfig> = {}, seed = 1) {
        this.config = { ...DEFAULT_CONFIG, ...config };
        this.seed = seed;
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
            towers: this.towers.map((t) => this.viewTower(t)),
            shop: this.config.towers,
            money: this.money,
            baseHp: this.baseHp,
            maxBaseHp: this.config.baseHp,
            seed: this.seed,
            wave: {
                number: this.wave.number,
                total: this.wave.spawns.length,
                remaining: this.wave.spawns.length - this.spawned + this.enemies.length,
                pattern: this.wave.pattern,
                composition: this.composition(),
                bonus: waveBonus(this.wave.number, this.config),
            },
            phase: this.countdown > 0 ? "intermission" : "wave",
            countdown: this.countdown,
            bestWave: this.bestWave,
            tick: this.tickCount,
            tickMs: this.config.tickMs,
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

    /** Recomeça a partida mantendo o recorde da sessão. Sem argumento, repete a mesma seed. */
    restart(seed = this.seed): void {
        this.seed = seed;
        this.resetState();
        this.notify();
    }

    /** Permitido com o jogo pausado: é uma ação do jogador, não passagem de tempo. */
    placeTower(x: number, y: number, type: TowerType = "pulso"): ActionResult<PlacementError> {
        if (this.outcome !== "playing") return { ok: false, reason: "partida encerrada" };
        const tileError = checkTile({ x, y }, this.towers);
        if (tileError) return { ok: false, reason: tileError };
        const { cost } = this.config.towers[type].levels[0];
        if (this.money < cost) return { ok: false, reason: "sem dinheiro" };

        this.money -= cost;
        this.towers.push({ x, y, type, level: 1, cooldown: 0 });
        this.notify();
        return { ok: true };
    }

    upgradeTower(x: number, y: number): ActionResult<UpgradeError> {
        if (this.outcome !== "playing") return { ok: false, reason: "partida encerrada" };
        const tower = this.towerAt(x, y);
        if (!tower) return { ok: false, reason: "nenhuma torre aqui" };
        const next = this.viewTower(tower).next;
        if (!next) return { ok: false, reason: "nível máximo" };
        if (this.money < next.cost) return { ok: false, reason: "sem dinheiro" };

        this.money -= next.cost;
        tower.level += 1;
        tower.cooldown = Math.min(tower.cooldown, next.interval);
        this.notify();
        return { ok: true };
    }

    sellTower(x: number, y: number): ActionResult<SellError> {
        if (this.outcome !== "playing") return { ok: false, reason: "partida encerrada" };
        const tower = this.towerAt(x, y);
        if (!tower) return { ok: false, reason: "nenhuma torre aqui" };

        this.money += this.viewTower(tower).sellValue;
        this.towers = this.towers.filter((t) => t !== tower);
        this.notify();
        return { ok: true };
    }

    /**
     * Ordem de cada passo: inimigos andam, surgem os próximos, torres disparam, resultado é avaliado.
     * No intervalo só a contagem regressiva e a recarga das torres avançam.
     */
    tick(): void {
        if (this.paused || this.outcome !== "playing") return;
        this.tickCount += 1;
        if (this.countdown > 0) {
            this.countdown -= 1;
            this.coolTowers();
            if (this.countdown === 0) this.recordWave();
            this.notify();
            return;
        }

        this.moveEnemies();
        this.spawnEnemies();
        this.coolTowers();
        this.fireTowers();

        if (this.baseHp <= 0) this.outcome = "defeat";
        else if (this.spawned === this.wave.spawns.length && this.enemies.length === 0) this.completeWave();
        this.notify();
    }

    private towerAt(x: number, y: number): Tower | undefined {
        return this.towers.find((t) => t.x === x && t.y === y);
    }

    private viewTower(tower: Tower): TowerView {
        const def = this.config.towers[tower.type];
        return {
            ...tower,
            name: def.name,
            maxLevel: def.levels.length,
            stats: def.levels[tower.level - 1],
            next: def.levels[tower.level] ?? null,
            sellValue: sellValue(def, tower.level, this.config.sellRatio),
        };
    }

    private resetState(): void {
        this.enemies = [];
        this.towers = [];
        this.money = this.config.startingMoney;
        this.baseHp = this.config.baseHp;
        this.tickCount = 0;
        this.paused = false;
        this.outcome = "playing";
        this.nextEnemyId = 1;
        this.prepareWave(1, this.config.firstWaveDelay);
    }

    private prepareWave(number: number, delay: number): void {
        this.wave = generateWave(number, this.seed, this.config);
        this.waveTick = 0;
        this.spawned = 0;
        this.countdown = delay;
        if (delay === 0) this.recordWave();
    }

    private completeWave(): void {
        this.money += waveBonus(this.wave.number, this.config);
        if (this.wave.number >= this.config.maxWaves) this.outcome = "victory";
        else this.prepareWave(this.wave.number + 1, this.config.waveDelay);
    }

    private recordWave(): void {
        this.bestWave = Math.max(this.bestWave, this.wave.number);
    }

    private composition(): Partial<Record<EnemyType, number>> {
        const counts: Partial<Record<EnemyType, number>> = {};
        for (const { type } of this.wave.spawns) counts[type] = (counts[type] ?? 0) + 1;
        return counts;
    }

    private moveEnemies(): void {
        for (const enemy of this.enemies) {
            const { speed } = this.config.enemies[enemy.type];
            enemy.progress += enemy.slowTicks > 0 ? Math.floor((speed * enemy.slowPercent) / 100) : speed;
            if (enemy.slowTicks > 0) enemy.slowTicks -= 1;
            enemy.pathIndex = Math.floor(enemy.progress / 100);
        }
        const arrived = this.enemies.filter((e) => e.pathIndex >= PATH.length - 1).length;
        this.baseHp = Math.max(0, this.baseHp - arrived);
        this.enemies = this.enemies.filter((e) => e.pathIndex < PATH.length - 1);
    }

    private spawnEnemies(): void {
        const { spawns, number } = this.wave;
        while (this.spawned < spawns.length && spawns[this.spawned].at <= this.waveTick) {
            const { type } = spawns[this.spawned];
            const hp = enemyHp(type, number, this.config);
            this.enemies.push({
                id: this.nextEnemyId,
                type,
                progress: 0,
                pathIndex: 0,
                hp,
                maxHp: hp,
                slowPercent: 100,
                slowTicks: 0,
            });
            this.nextEnemyId += 1;
            this.spawned += 1;
        }
        this.waveTick += 1;
    }

    private coolTowers(): void {
        for (const tower of this.towers) if (tower.cooldown > 0) tower.cooldown -= 1;
    }

    private fireTowers(): void {
        for (const tower of this.towers) {
            if (tower.cooldown > 0) continue;
            const { area, levels } = this.config.towers[tower.type];
            const stats = levels[tower.level - 1];
            const targets = area
                ? this.enemies.filter((e) => distance(tower, PATH[e.pathIndex]) <= stats.range)
                : [pickTarget(tower, this.enemies, stats.range)].filter((e) => e !== undefined);
            if (targets.length === 0) continue;

            tower.cooldown = stats.interval;
            for (const target of targets) this.hit(target, stats);
        }
    }

    private hit(target: Enemy, { damage, slow }: TowerLevel): void {
        const { armor, reward } = this.config.enemies[target.type];
        target.hp -= damageAfterArmor(damage, armor);
        if (slow) applySlow(target, slow);
        if (target.hp <= 0) {
            this.enemies = this.enemies.filter((e) => e !== target);
            this.money += reward;
        }
    }

    private notify(): void {
        if (this.listeners.size === 0) return;
        const snapshot = this.getSnapshot();
        for (const listener of this.listeners) {
            listener(snapshot);
        }
    }
}
