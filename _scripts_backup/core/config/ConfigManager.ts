/**
 * D-004: 配置表管理器
 * 类型安全查询，预加载与缓存
 */
import { Singleton } from '../../framework/Singleton';
import { ResourceManager } from '../../framework/ResourceManager';
import { Logger } from '../../framework/Logger';
import { ICfgEnemy, ICfgSkill, ICfgBuff, ICfgItem, ICfgEvent, ICfgProfession, ICfgFloor } from '../../data/interfaces/ConfigInterfaces';
import { ConfigName } from './ConfigTypes';

export class ConfigManager extends Singleton {
    private _configs: Map<string, any[]> = new Map();
    private _indexedConfigs: Map<string, Map<string, any>> = new Map();
    private _loaded: boolean = false;
    private _log = Logger.create('ConfigMgr');

    /** 是否已加载 */
    get isLoaded(): boolean {
        return this._loaded;
    }

    /** 预加载全部配置表 */
    async preload(configNames: ConfigName[]): Promise<void> {
        const resMgr = ResourceManager.getInstance();
        const promises = configNames.map(async (name) => {
            try {
                const data = await resMgr.loadJson(`configs/${name}`);
                if (Array.isArray(data)) {
                    this._configs.set(name, data);
                    // 建立 id 索引
                    const indexed = new Map<string, any>();
                    for (const item of data) {
                        if (item.id !== undefined) {
                            indexed.set(String(item.id), item);
                        }
                    }
                    this._indexedConfigs.set(name, indexed);
                    this._log.info(`Config loaded: ${name} (${data.length} entries)`);
                } else {
                    this._log.warn(`Config ${name} is not an array`);
                }
            } catch (e) {
                this._log.error(`Failed to load config: ${name}`, e);
            }
        });

        await Promise.all(promises);
        this._loaded = true;
        this._log.info(`All configs loaded (${this._configs.size} tables)`);
    }

    /** 获取原始配置数组 */
    getConfigArray<T>(name: ConfigName): T[] {
        const data = this._configs.get(name);
        if (!data) {
            this._log.error(`Config not loaded: ${name}`);
            return [];
        }
        return data as T[];
    }

    /** 通过 ID 查询单条配置 */
    getById<T>(name: ConfigName, id: string): T | null {
        const indexed = this._indexedConfigs.get(name);
        if (!indexed) {
            this._log.error(`Config not loaded: ${name}`);
            return null;
        }
        return (indexed.get(id) as T) ?? null;
    }

    // ========== 类型安全的便捷方法 ==========

    getEnemy(id: string): ICfgEnemy | null {
        return this.getById<ICfgEnemy>('enemies_floor0', id);
    }

    getSkill(id: string): ICfgSkill | null {
        return this.getById<ICfgSkill>('skills_basic', id);
    }

    getBuff(id: string): ICfgBuff | null {
        return this.getById<ICfgBuff>('buffs_basic', id);
    }

    getItem(id: string): ICfgItem | null {
        return this.getById<ICfgItem>('items_basic', id);
    }

    getEvent(id: string): ICfgEvent | null {
        return this.getById<ICfgEvent>('events_basic', id);
    }

    getProfession(id: string): ICfgProfession | null {
        return this.getById<ICfgProfession>('professions', id);
    }

    getFloor(index: number): ICfgFloor | null {
        return this.getById<ICfgFloor>('floors', String(index));
    }

    /** 获取全部敌人配置 */
    getAllEnemies(): ICfgEnemy[] {
        return this.getConfigArray<ICfgEnemy>('enemies_floor0');
    }

    /** 获取全部技能配置 */
    getAllSkills(): ICfgSkill[] {
        return this.getConfigArray<ICfgSkill>('skills_basic');
    }

    /** 清空缓存 */
    clearAll(): void {
        this._configs.clear();
        this._indexedConfigs.clear();
        this._loaded = false;
    }

    protected onDestroy(): void {
        this.clearAll();
    }
}
