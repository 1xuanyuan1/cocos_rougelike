/**
 * D-007: 伪随机保底系统
 * 连续失败次数达到阈值时强制返回 true
 */
export class PitySystem {
    private _counters: Map<string, number> = new Map();
    private _thresholds: Map<string, number> = new Map();

    /** 注册保底类型 */
    register(key: string, threshold: number): void {
        this._thresholds.set(key, threshold);
        this._counters.set(key, 0);
    }

    /**
     * 检查保底是否触发
     * @param key 保底类型 key
     * @param succeeded 本次是否成功（如掉落了稀有物品）
     * @returns true = 强制触发保底
     */
    check(key: string, succeeded: boolean): boolean {
        const threshold = this._thresholds.get(key);
        if (threshold === undefined) return false;

        if (succeeded) {
            this._counters.set(key, 0);
            return false;
        }

        const count = (this._counters.get(key) ?? 0) + 1;
        this._counters.set(key, count);

        if (count >= threshold) {
            this._counters.set(key, 0);
            return true; // 触发保底
        }
        return false;
    }

    /** 重置指定计数器 */
    reset(key: string): void {
        this._counters.set(key, 0);
    }

    /** 重置全部 */
    resetAll(): void {
        this._counters.forEach((_, key) => {
            this._counters.set(key, 0);
        });
    }

    /** 获取当前连续失败次数 */
    getCount(key: string): number {
        return this._counters.get(key) ?? 0;
    }

    /** 序列化 */
    serialize(): Record<string, number> {
        const data: Record<string, number> = {};
        this._counters.forEach((count, key) => {
            data[key] = count;
        });
        return data;
    }

    /** 反序列化 */
    deserialize(data: Record<string, number>): void {
        for (const key in data) {
            this._counters.set(key, data[key]);
        }
    }
}
