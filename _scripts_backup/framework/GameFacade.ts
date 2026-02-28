/**
 * F-010: 统一门面类
 * 通过静态属性快捷访问所有 Manager 单例
 */
import { TimerManager } from './TimerManager';
import { ResourceManager } from './ResourceManager';
import { AudioManager } from './AudioManager';

export class GameFacade {
    static get timer(): TimerManager {
        return TimerManager.getInstance();
    }

    static get res(): ResourceManager {
        return ResourceManager.getInstance();
    }

    static get audio(): AudioManager {
        return AudioManager.getInstance();
    }

    // 以下 Manager 在后续节点实现后逐步添加
    // static get config(): ConfigManager { return ConfigManager.getInstance(); }
    // static get random(): RandomManager { return RandomManager.getInstance(); }
    // static get combat(): CombatManager { return CombatManager.getInstance(); }
    // static get run(): RunManager { return RunManager.getInstance(); }
    // static get save(): SaveManager { return SaveManager.getInstance(); }
    // static get meta(): MetaProgressionManager { return MetaProgressionManager.getInstance(); }
    // static get character(): CharacterManager { return CharacterManager.getInstance(); }
    // static get ui(): UIManager { return UIManager.getInstance(); }
}
