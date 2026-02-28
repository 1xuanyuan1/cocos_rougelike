/**
 * F-001: 泛型单例基类
 * 使用 Map 存储实例，支持 getInstance / destroyInstance
 */
export class Singleton {
    private static _instances: Map<Function, any> = new Map();

    static getInstance<T extends Singleton>(this: new () => T): T {
        const ctor = this;
        if (!Singleton._instances.has(ctor)) {
            Singleton._instances.set(ctor, new ctor());
        }
        return Singleton._instances.get(ctor) as T;
    }

    static destroyInstance<T extends Singleton>(this: new () => T): void {
        const ctor = this;
        const instance = Singleton._instances.get(ctor);
        if (instance) {
            instance.onDestroy?.();
            Singleton._instances.delete(ctor);
        }
    }

    static destroyAll(): void {
        Singleton._instances.forEach((instance) => {
            instance.onDestroy?.();
        });
        Singleton._instances.clear();
    }

    protected onDestroy(): void {
        // 子类可重写，在销毁时释放资源
    }
}
