/**
 * F-002: 静态事件总线
 * 支持 on / off / emit / once / clear
 */
type EventCallback = (...args: any[]) => void;

interface EventEntry {
    callback: EventCallback;
    context: any;
    once: boolean;
}

export class EventBus {
    private static _listeners: Map<string, EventEntry[]> = new Map();

    /** 注册事件监听 */
    static on(event: string, callback: EventCallback, context?: any): void {
        if (!this._listeners.has(event)) {
            this._listeners.set(event, []);
        }
        this._listeners.get(event)!.push({ callback, context, once: false });
    }

    /** 注册一次性事件监听 */
    static once(event: string, callback: EventCallback, context?: any): void {
        if (!this._listeners.has(event)) {
            this._listeners.set(event, []);
        }
        this._listeners.get(event)!.push({ callback, context, once: true });
    }

    /** 移除指定回调 */
    static off(event: string, callback: EventCallback, context?: any): void {
        const entries = this._listeners.get(event);
        if (!entries) return;

        for (let i = entries.length - 1; i >= 0; i--) {
            const entry = entries[i];
            if (entry.callback === callback && (!context || entry.context === context)) {
                entries.splice(i, 1);
            }
        }

        if (entries.length === 0) {
            this._listeners.delete(event);
        }
    }

    /** 触发事件 */
    static emit(event: string, ...args: any[]): void {
        const entries = this._listeners.get(event);
        if (!entries) return;

        // 复制一份以防回调中修改列表
        const snapshot = entries.slice();
        for (const entry of snapshot) {
            entry.callback.apply(entry.context, args);
            if (entry.once) {
                this.off(event, entry.callback, entry.context);
            }
        }
    }

    /** 清空指定事件或全部事件 */
    static clear(event?: string): void {
        if (event) {
            this._listeners.delete(event);
        } else {
            this._listeners.clear();
        }
    }

    /** 获取指定事件的监听器数量（调试用） */
    static listenerCount(event: string): number {
        return this._listeners.get(event)?.length ?? 0;
    }
}
