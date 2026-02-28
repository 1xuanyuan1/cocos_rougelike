/**
 * F-007: 定时器管理器
 * 支持 setTimeout / setInterval / clearTimer / pause / resume
 * 基于外部 update(dt) 驱动，不依赖 Cocos Component
 */
import { Singleton } from './Singleton';

interface TimerEntry {
    id: number;
    delay: number;
    elapsed: number;
    repeat: boolean;
    interval: number;
    callback: () => void;
    paused: boolean;
}

export class TimerManager extends Singleton {
    private _timers: Map<number, TimerEntry> = new Map();
    private _nextId: number = 1;
    private _globalPaused: boolean = false;

    /** 延迟执行一次 */
    setTimeout(callback: () => void, delay: number): number {
        const id = this._nextId++;
        this._timers.set(id, {
            id,
            delay,
            elapsed: 0,
            repeat: false,
            interval: 0,
            callback,
            paused: false,
        });
        return id;
    }

    /** 重复执行 */
    setInterval(callback: () => void, interval: number): number {
        const id = this._nextId++;
        this._timers.set(id, {
            id,
            delay: interval,
            elapsed: 0,
            repeat: true,
            interval,
            callback,
            paused: false,
        });
        return id;
    }

    /** 取消定时器 */
    clearTimer(id: number): void {
        this._timers.delete(id);
    }

    /** 全局暂停 */
    pause(): void {
        this._globalPaused = true;
    }

    /** 全局恢复 */
    resume(): void {
        this._globalPaused = false;
    }

    /** 每帧驱动，由外部调用 */
    update(dt: number): void {
        if (this._globalPaused) return;

        const toRemove: number[] = [];

        this._timers.forEach((timer) => {
            if (timer.paused) return;

            timer.elapsed += dt;
            if (timer.elapsed >= timer.delay) {
                timer.callback();
                if (timer.repeat) {
                    timer.elapsed -= timer.delay;
                } else {
                    toRemove.push(timer.id);
                }
            }
        });

        for (const id of toRemove) {
            this._timers.delete(id);
        }
    }

    /** 清空所有定时器 */
    clearAll(): void {
        this._timers.clear();
    }

    get timerCount(): number {
        return this._timers.size;
    }

    protected onDestroy(): void {
        this.clearAll();
    }
}
