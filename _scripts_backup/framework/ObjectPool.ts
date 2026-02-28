/**
 * F-006: 泛型对象池
 * 支持 get / put / preWarm / clear / shrink，自动扩容
 */
export interface IPoolable {
    /** 从池中取出时调用 */
    onGet?(): void;
    /** 放回池中时调用 */
    onPut?(): void;
}

export class ObjectPool<T extends IPoolable> {
    private _pool: T[] = [];
    private _factory: () => T;
    private _maxSize: number;

    constructor(factory: () => T, maxSize: number = 256) {
        this._factory = factory;
        this._maxSize = maxSize;
    }

    /** 预热：提前创建指定数量的对象 */
    preWarm(count: number): void {
        for (let i = 0; i < count; i++) {
            if (this._pool.length >= this._maxSize) break;
            this._pool.push(this._factory());
        }
    }

    /** 取出一个对象（池空时自动创建） */
    get(): T {
        const obj = this._pool.length > 0 ? this._pool.pop()! : this._factory();
        obj.onGet?.();
        return obj;
    }

    /** 放回对象到池中 */
    put(obj: T): void {
        obj.onPut?.();
        if (this._pool.length < this._maxSize) {
            this._pool.push(obj);
        }
    }

    /** 清空池 */
    clear(): void {
        this._pool.length = 0;
    }

    /** 缩减到指定大小 */
    shrink(targetSize: number): void {
        if (this._pool.length > targetSize) {
            this._pool.length = targetSize;
        }
    }

    /** 当前池中可用对象数量 */
    get size(): number {
        return this._pool.length;
    }
}
