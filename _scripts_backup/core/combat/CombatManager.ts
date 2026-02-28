/**
 * C-013: 战斗主控制器
 * startCombat / executePlayerAction / processEnemyTurn / endCombat
 */
import { Singleton } from '../../framework/Singleton';
import { EventBus } from '../../framework/EventBus';
import { GameEvents } from '../../framework/GameEvents';
import { Logger } from '../../framework/Logger';
import { ECombatState, EFaction, EActionType, EIntentType } from '../../data/enums/GameEnums';
import { ICombatEntity, ICombatFormation, ICombatAction, IEnemyIntent } from '../../data/interfaces/CoreInterfaces';
import { ICfgEnemy, ICfgSkill } from '../../data/interfaces/ConfigInterfaces';
import { CombatStateMachine } from './CombatStateMachine';
import { CombatEntityFactory } from './CombatEntityFactory';
import { ActionResolver } from './ActionResolver';
import { IntentSystem } from './IntentSystem';
import { DamageCalculator } from './DamageCalculator';
import { BasicActions } from './BasicActions';
import { BuffSystem } from '../buff/BuffSystem';
import { SkillSystem } from '../skill/SkillSystem';
import { ComboSystem } from '../skill/ComboSystem';
import { ConfigManager } from '../config/ConfigManager';
import { SeededRandom } from '../config/RandomManager';

const log = Logger.create('CombatMgr');

/** 战斗结果 */
export interface ICombatResult {
    victory: boolean;
    expGained: number;
    goldGained: number;
    turnsUsed: number;
}

export class CombatManager extends Singleton {
    private _sm!: CombatStateMachine;
    private _intentSystem = new IntentSystem();

    private _player: ICombatEntity | null = null;
    private _enemies: ICombatEntity[] = [];
    private _allEntities: ICombatEntity[] = [];
    private _actionQueue: string[] = [];
    private _currentActorIdx: number = 0;
    private _turnCount: number = 0;
    private _rng!: SeededRandom;

    /** 敌人意图缓存 */
    private _intents: Map<string, IEnemyIntent> = new Map();

    /** 战斗是否进行中 */
    private _active: boolean = false;

    get isActive(): boolean { return this._active; }
    get player(): ICombatEntity | null { return this._player; }
    get enemies(): ICombatEntity[] { return this._enemies; }
    get turnCount(): number { return this._turnCount; }

    /** 获取敌人意图 */
    getIntent(enemyUid: string): IEnemyIntent | undefined {
        return this._intents.get(enemyUid);
    }

    /** 开始战斗 */
    startCombat(player: ICombatEntity, formation: ICombatFormation, rng: SeededRandom): void {
        this._player = player;
        this._rng = rng;
        this._turnCount = 0;
        this._active = true;
        this._intents.clear();
        this._intentSystem.reset();

        // 创建敌人
        this._enemies = [];
        const cfgMgr = ConfigManager.getInstance();
        for (const entry of formation.enemies) {
            const cfg = cfgMgr.getEnemy(entry.configId);
            if (cfg) {
                const enemy = CombatEntityFactory.createEnemy(cfg, entry.level);
                this._enemies.push(enemy);
            }
        }

        this._allEntities = [this._player, ...this._enemies];

        // 生成初始意图
        this._generateAllIntents();

        log.info(`Combat started: ${player.name} vs ${this._enemies.map(e => e.name).join(', ')}`);
        EventBus.emit(GameEvents.COMBAT_START, this._allEntities);

        // 进入第一回合
        this._startTurn();
    }

    /** 执行玩家行动 */
    executePlayerAction(action: ICombatAction): void {
        if (!this._player || !this._active) return;

        switch (action.type) {
            case EActionType.NORMAL_ATTACK: {
                const target = this._findEntity(action.targetUid);
                if (target) {
                    const result = BasicActions.normalAttack(this._player, target, this._rng);
                    EventBus.emit(GameEvents.ENTITY_DAMAGED, target.uid, result);
                }
                break;
            }
            case EActionType.SKILL: {
                const target = this._findEntity(action.targetUid);
                const skillCfg = ConfigManager.getInstance().getSkill(action.skillId!);
                if (target && skillCfg) {
                    const targets = [target]; // TODO: 根据 targetType 选择多目标
                    SkillSystem.castSkill(this._player, skillCfg, targets, this._allEntities, this._rng);

                    // 检查连携
                    const combo = ComboSystem.checkCombo(this._player);
                    if (combo) {
                        EventBus.emit(GameEvents.COMBO_TRIGGER, this._player.uid, combo);
                    }
                }
                break;
            }
            case EActionType.DEFEND:
                BasicActions.defend(this._player);
                break;
            case EActionType.SKIP:
                break;
        }

        EventBus.emit(GameEvents.PLAYER_INPUT_DONE, action);

        // 检查死亡
        if (this._checkCombatEnd()) return;

        // 继续处理剩余行动者
        this._processNextActor();
    }

    /** 处理当前 actor 的行动（敌人 AI） */
    private _processNextActor(): void {
        this._currentActorIdx++;

        while (this._currentActorIdx < this._actionQueue.length) {
            const uid = this._actionQueue[this._currentActorIdx];
            const entity = this._findEntity(uid);

            if (!entity || !entity.isAlive) {
                this._currentActorIdx++;
                continue;
            }

            if (entity.faction === EFaction.PLAYER) {
                // 等待玩家输入
                EventBus.emit(GameEvents.PLAYER_INPUT_WAIT);
                return;
            }

            // 敌人行动
            if (!BuffSystem.isStunned(entity)) {
                this._processEnemyAction(entity);
            }

            if (this._checkCombatEnd()) return;

            this._currentActorIdx++;
        }

        // 所有人行动完毕，回合结束
        this._endTurn();
    }

    /** 处理敌人行动 */
    private _processEnemyAction(enemy: ICombatEntity): void {
        const intent = this._intents.get(enemy.uid);
        if (!intent || !this._player) return;

        switch (intent.type) {
            case EIntentType.ATTACK: {
                if (intent.skillId) {
                    const skillCfg = ConfigManager.getInstance().getSkill(intent.skillId);
                    if (skillCfg) {
                        SkillSystem.castSkill(enemy, skillCfg, [this._player], this._allEntities, this._rng);
                    }
                } else {
                    BasicActions.normalAttack(enemy, this._player, this._rng);
                }
                break;
            }
            case EIntentType.DEFEND:
                BasicActions.defend(enemy);
                break;
            case EIntentType.BUFF_SELF: {
                if (intent.skillId) {
                    const skillCfg = ConfigManager.getInstance().getSkill(intent.skillId);
                    if (skillCfg) {
                        SkillSystem.castSkill(enemy, skillCfg, [enemy], this._allEntities, this._rng);
                    }
                }
                break;
            }
            case EIntentType.HEAL_SELF: {
                const healAmount = Math.floor(enemy.maxHp * 0.1);
                DamageCalculator.applyHeal(enemy, healAmount);
                EventBus.emit(GameEvents.ENTITY_HEALED, enemy.uid, healAmount);
                break;
            }
            default:
                BasicActions.normalAttack(enemy, this._player, this._rng);
                break;
        }

        EventBus.emit(GameEvents.ACTION_COMPLETE, enemy.uid, intent);
    }

    /** 开始新回合 */
    private _startTurn(): void {
        this._turnCount++;
        log.debug(`=== Turn ${this._turnCount} ===`);
        EventBus.emit(GameEvents.TURN_START, this._turnCount);

        // Buff tick（回合开始）
        for (const entity of this._allEntities) {
            if (entity.isAlive) {
                BuffSystem.tickBuffs(entity, 'start');
            }
        }

        // 玩家资源回复
        if (this._player?.isAlive) {
            SkillSystem.regenResource(this._player, 5);
        }

        if (this._checkCombatEnd()) return;

        // 行动排序
        this._actionQueue = ActionResolver.resolveOrder(this._allEntities);
        this._currentActorIdx = 0;

        // 找到第一个行动者
        const firstUid = this._actionQueue[0];
        const first = this._findEntity(firstUid);

        if (first?.faction === EFaction.PLAYER) {
            EventBus.emit(GameEvents.PLAYER_INPUT_WAIT);
        } else {
            this._processCurrentAndContinue();
        }
    }

    /** 从当前位置开始处理敌人直到遇到玩家 */
    private _processCurrentAndContinue(): void {
        while (this._currentActorIdx < this._actionQueue.length) {
            const uid = this._actionQueue[this._currentActorIdx];
            const entity = this._findEntity(uid);

            if (!entity || !entity.isAlive) {
                this._currentActorIdx++;
                continue;
            }

            if (entity.faction === EFaction.PLAYER) {
                EventBus.emit(GameEvents.PLAYER_INPUT_WAIT);
                return;
            }

            if (!BuffSystem.isStunned(entity)) {
                this._processEnemyAction(entity);
            }

            if (this._checkCombatEnd()) return;
            this._currentActorIdx++;
        }

        this._endTurn();
    }

    /** 回合结束 */
    private _endTurn(): void {
        // Buff tick（回合结束）
        for (const entity of this._allEntities) {
            if (entity.isAlive) {
                BuffSystem.tickBuffs(entity, 'end');
                BasicActions.clearDefendBuff(entity);
                SkillSystem.tickCooldowns(entity);
            }
        }

        if (this._checkCombatEnd()) return;

        EventBus.emit(GameEvents.TURN_END, this._turnCount);

        // 生成下回合意图
        this._generateAllIntents();

        // 下一回合
        this._startTurn();
    }

    /** 检查战斗是否结束 */
    private _checkCombatEnd(): boolean {
        if (!this._player?.isAlive) {
            this._endCombat(false);
            return true;
        }

        const aliveEnemies = this._enemies.filter((e) => e.isAlive);
        if (aliveEnemies.length === 0) {
            this._endCombat(true);
            return true;
        }

        return false;
    }

    /** 结束战斗 */
    private _endCombat(victory: boolean): void {
        this._active = false;

        let expGained = 0;
        let goldGained = 0;

        if (victory) {
            const cfgMgr = ConfigManager.getInstance();
            for (const enemy of this._enemies) {
                const cfg = cfgMgr.getEnemy(enemy.configId);
                if (cfg) {
                    expGained += cfg.expReward;
                    goldGained += cfg.goldReward;
                }
            }
        }

        const result: ICombatResult = {
            victory,
            expGained,
            goldGained,
            turnsUsed: this._turnCount,
        };

        log.info(`Combat ended: ${victory ? 'VICTORY' : 'DEFEAT'} in ${this._turnCount} turns`);
        EventBus.emit(victory ? GameEvents.COMBAT_WIN : GameEvents.COMBAT_LOSE, result);
        EventBus.emit(GameEvents.COMBAT_END, result);
    }

    /** 生成全部敌人意图 */
    private _generateAllIntents(): void {
        this._intents.clear();
        const cfgMgr = ConfigManager.getInstance();
        for (const enemy of this._enemies) {
            if (!enemy.isAlive) continue;
            const cfg = cfgMgr.getEnemy(enemy.configId);
            if (cfg) {
                const intent = this._intentSystem.generateIntent(enemy, cfg, this._rng);
                this._intents.set(enemy.uid, intent);
            }
        }
    }

    private _findEntity(uid?: string): ICombatEntity | null {
        if (!uid) return null;
        return this._allEntities.find((e) => e.uid === uid) ?? null;
    }

    /** 重置（新战斗前） */
    reset(): void {
        this._player = null;
        this._enemies = [];
        this._allEntities = [];
        this._actionQueue = [];
        this._intents.clear();
        this._active = false;
        this._turnCount = 0;
        this._intentSystem.reset();
    }

    protected onDestroy(): void {
        this.reset();
    }
}
