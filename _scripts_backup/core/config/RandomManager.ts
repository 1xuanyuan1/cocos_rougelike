/**
 * D-006: 随机数管理器 + 内置 SeededRandom
 * 确定性随机，子种子派生，不依赖外部 seedrandom 库
 */
import { Singleton } from '../../framework/Singleton';
import { Logger } from '../../framework/Logger';

/**
 * 简易确定性伪随机数生成器（Mulberry32 算法）
 * 无需引入第三方库，32 位种子即可产生优质伪随机序列
 */
export class SeededRandom {
    private _state: number;

    constructor(seed: number | string) {
        this._state = typeof seed === 'string' ? SeededRandom.hashString(seed) : seed;
        if (this._state === 0) this._state = 1;
    }

    /** 字符串转哈希数值 */
    static hashString(str: string): number {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const ch = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + ch;
            hash |= 0; // 转 32 位整数
        }
        return Math.abs(hash) || 1;
    }

    /** 返回 [0, 1) 浮点数 */
    float(): number {
        let t = this._state += 0x6D2B79F5;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    /** 返回 [min, max] 整数 */
    intBetween(min: number, max: number): number {
        return min + Math.floor(this.float() * (max - min + 1));
    }

    /** 返回 [min, max) 浮点 */
    floatBetween(min: number, max: number): number {
        return min + this.float() * (max - min);
    }

    /** 从数组中随机选取一个 */
    pick<T>(arr: T[]): T {
        return arr[Math.floor(this.float() * arr.length)];
    }

    /** 从数组中随机选取 n 个（不重复） */
    sample<T>(arr: T[], n: number): T[] {
        const copy = arr.slice();
        const result: T[] = [];
        const count = Math.min(n, copy.length);
        for (let i = 0; i < count; i++) {
            const idx = Math.floor(this.float() * copy.length);
            result.push(copy.splice(idx, 1)[0]);
        }
        return result;
    }

    /** Fisher-Yates 洗牌 */
    shuffle<T>(arr: T[]): T[] {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(this.float() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    /** 带权重随机选取 */
    weightedPick<T>(items: T[], weights: number[]): T {
        const totalWeight = weights.reduce((a, b) => a + b, 0);
        let roll = this.float() * totalWeight;
        for (let i = 0; i < items.length; i++) {
            roll -= weights[i];
            if (roll <= 0) return items[i];
        }
        return items[items.length - 1];
    }

    /** 概率判定 */
    chance(probability: number): boolean {
        return this.float() < probability;
    }

    /** 派生子种子 RNG */
    derive(salt: string): SeededRandom {
        const childSeed = SeededRandom.hashString(`${this._state}_${salt}`);
        return new SeededRandom(childSeed);
    }
}

export class RandomManager extends Singleton {
    private _masterSeed: string = '';
    private _masterRng!: SeededRandom;
    private _subRngs: Map<string, SeededRandom> = new Map();
    private _log = Logger.create('RandMgr');

    /** 设置主种子 */
    setSeed(seed: string): void {
        this._masterSeed = seed;
        this._masterRng = new SeededRandom(seed);
        this._subRngs.clear();
        this._log.info(`Seed set: ${seed}`);
    }

    /** 获取主 RNG */
    get master(): SeededRandom {
        return this._masterRng;
    }

    get seed(): string {
        return this._masterSeed;
    }

    /** 获取楼层子 RNG */
    getFloorRng(floorIndex: number): SeededRandom {
        const key = `floor_${floorIndex}`;
        if (!this._subRngs.has(key)) {
            this._subRngs.set(key, this._masterRng.derive(key));
        }
        return this._subRngs.get(key)!;
    }

    /** 获取战斗子 RNG */
    getCombatRng(combatId: string): SeededRandom {
        const key = `combat_${combatId}`;
        if (!this._subRngs.has(key)) {
            this._subRngs.set(key, this._masterRng.derive(key));
        }
        return this._subRngs.get(key)!;
    }

    /** 获取掉落子 RNG */
    getLootRng(roomId: string): SeededRandom {
        const key = `loot_${roomId}`;
        if (!this._subRngs.has(key)) {
            this._subRngs.set(key, this._masterRng.derive(key));
        }
        return this._subRngs.get(key)!;
    }

    /** 生成随机种子字符串 */
    static generateSeed(): string {
        return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    }

    protected onDestroy(): void {
        this._subRngs.clear();
    }
}
