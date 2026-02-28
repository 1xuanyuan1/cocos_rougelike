/**
 * C-006: 敌人意图系统
 * 根据 AI 行为模式生成下回合意图
 */
import { ICombatEntity, IEnemyIntent } from '../../data/interfaces/CoreInterfaces';
import { ICfgEnemy, IAIPattern, IIntentDef } from '../../data/interfaces/ConfigInterfaces';
import { EIntentType } from '../../data/enums/GameEnums';
import { SeededRandom } from '../config/RandomManager';
import { Logger } from '../../framework/Logger';

const log = Logger.create('IntentSys');

export class IntentSystem {
    /** 每个敌人当前在序列中的位置 */
    private _sequenceIndices: Map<string, number> = new Map();

    /** 生成敌人下一回合意图 */
    generateIntent(entity: ICombatEntity, cfg: ICfgEnemy, rng: SeededRandom): IEnemyIntent {
        const pattern = cfg.aiPattern;

        switch (pattern.type) {
            case 'sequence':
                return this._fromSequence(entity.uid, pattern, entity);
            case 'weighted_random':
                return this._fromWeightedRandom(pattern, entity, rng);
            case 'conditional':
                return this._fromConditional(pattern, entity, rng);
            default:
                return { type: EIntentType.ATTACK, estimatedValue: entity.atk };
        }
    }

    /** 序列模式 */
    private _fromSequence(uid: string, pattern: IAIPattern, entity: ICombatEntity): IEnemyIntent {
        const seq = pattern.sequence;
        if (!seq || seq.length === 0) {
            return { type: EIntentType.ATTACK, estimatedValue: entity.atk };
        }

        const idx = this._sequenceIndices.get(uid) ?? 0;
        const intentDef = seq[idx % seq.length];
        this._sequenceIndices.set(uid, idx + 1);

        return this._defToIntent(intentDef, entity);
    }

    /** 权重随机模式 */
    private _fromWeightedRandom(pattern: IAIPattern, entity: ICombatEntity, rng: SeededRandom): IEnemyIntent {
        const weights = pattern.weights;
        if (!weights || weights.length === 0) {
            return { type: EIntentType.ATTACK, estimatedValue: entity.atk };
        }

        const items = weights.map((w) => w.intent);
        const wts = weights.map((w) => w.weight);
        const chosen = rng.weightedPick(items, wts);
        return this._defToIntent(chosen, entity);
    }

    /** 条件模式 */
    private _fromConditional(pattern: IAIPattern, entity: ICombatEntity, rng: SeededRandom): IEnemyIntent {
        const conditions = pattern.conditions;
        if (conditions) {
            for (const cond of conditions) {
                if (this._checkCondition(cond.condition, entity)) {
                    return this._defToIntent(cond.intent, entity);
                }
            }
        }

        if (pattern.fallback) {
            return this._defToIntent(pattern.fallback, entity);
        }

        return { type: EIntentType.ATTACK, estimatedValue: entity.atk };
    }

    /** 将意图定义转为运行时意图 */
    private _defToIntent(def: IIntentDef, entity: ICombatEntity): IEnemyIntent {
        const estimatedValue = (def.damageMultiplier ?? 1.0) * entity.atk;
        return {
            type: def.type as EIntentType,
            estimatedValue: Math.floor(estimatedValue),
            skillId: def.skillId,
        };
    }

    /** 简单条件检查 */
    private _checkCondition(condition: any, entity: ICombatEntity): boolean {
        if (!condition) return true;
        switch (condition.type) {
            case 'hp_below':
                return entity.hp / entity.maxHp < condition.value;
            case 'hp_above':
                return entity.hp / entity.maxHp > condition.value;
            case 'has_buff':
                return entity.buffs.some((b) => b.buffId === condition.value);
            case 'always':
                return true;
            default:
                return false;
        }
    }

    /** 重置序列索引（新战斗时调用） */
    reset(): void {
        this._sequenceIndices.clear();
    }
}
