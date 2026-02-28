/**
 * F-008: 资源管理器
 * 封装 Cocos resources.load/release，引用计数、加载进度回调
 */
import { resources, Asset, JsonAsset, SpriteFrame, Prefab, AudioClip } from 'cc';
import { Singleton } from './Singleton';
import { Logger } from './Logger';

interface RefEntry {
    asset: Asset;
    refCount: number;
}

export class ResourceManager extends Singleton {
    private _cache: Map<string, RefEntry> = new Map();
    private _log = Logger.create('ResMgr');

    /** 加载单个资源 */
    load<T extends Asset>(path: string, type: new (...args: any[]) => T): Promise<T> {
        const cached = this._cache.get(path);
        if (cached) {
            cached.refCount++;
            this._log.debug(`Cache hit: ${path} (ref=${cached.refCount})`);
            return Promise.resolve(cached.asset as T);
        }

        return new Promise((resolve, reject) => {
            resources.load(path, type, (err, asset) => {
                if (err) {
                    this._log.error(`Load failed: ${path}`, err);
                    reject(err);
                    return;
                }
                this._cache.set(path, { asset, refCount: 1 });
                this._log.debug(`Loaded: ${path}`);
                resolve(asset as T);
            });
        });
    }

    /** 加载 JSON 配置 */
    loadJson(path: string): Promise<any> {
        return this.load(path, JsonAsset).then((ja) => ja.json);
    }

    /** 加载目录下所有资源 */
    loadDir<T extends Asset>(
        dir: string,
        type: new (...args: any[]) => T,
        onProgress?: (loaded: number, total: number) => void
    ): Promise<T[]> {
        return new Promise((resolve, reject) => {
            resources.loadDir(
                dir,
                type,
                (loaded, total) => {
                    onProgress?.(loaded, total);
                },
                (err, assets) => {
                    if (err) {
                        this._log.error(`LoadDir failed: ${dir}`, err);
                        reject(err);
                        return;
                    }
                    for (const asset of assets) {
                        const key = `${dir}/${asset.name}`;
                        if (!this._cache.has(key)) {
                            this._cache.set(key, { asset, refCount: 1 });
                        } else {
                            this._cache.get(key)!.refCount++;
                        }
                    }
                    this._log.debug(`LoadDir: ${dir} (${assets.length} assets)`);
                    resolve(assets as T[]);
                }
            );
        });
    }

    /** 释放资源（引用计数归零后真正释放） */
    release(path: string): void {
        const entry = this._cache.get(path);
        if (!entry) return;

        entry.refCount--;
        if (entry.refCount <= 0) {
            entry.asset.decRef();
            this._cache.delete(path);
            this._log.debug(`Released: ${path}`);
        }
    }

    /** 获取缓存中的资源 */
    getCache<T extends Asset>(path: string): T | null {
        const entry = this._cache.get(path);
        return entry ? (entry.asset as T) : null;
    }

    /** 释放全部 */
    releaseAll(): void {
        this._cache.forEach((entry) => {
            entry.asset.decRef();
        });
        this._cache.clear();
        this._log.info('All resources released');
    }

    get cacheSize(): number {
        return this._cache.size;
    }

    protected onDestroy(): void {
        this.releaseAll();
    }
}
