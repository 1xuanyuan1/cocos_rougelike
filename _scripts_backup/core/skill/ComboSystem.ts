/**
 * C-012: 连携系统
 * 检查 actionHistory 中最近 N 个技能是否匹配连携规则
 */
import { ICombatEntity } from '../../data/interfaces/CoreInterfaces';
import { EventBus } from '../../framework/EventBus';
import { GameEvents } from '../../framework/GameEvents';
import { Logger } from '../../framework/Logger';

const log = Logger.create('ComboSys');

/** 连携规则定义 */
export interface IComboRule {
    id: string;
    name: string;
    /** 需要的技能序列 */
    sequence: string[];
    /** 连携效果描述 */
    description: string;
    /** 效果类型 */
    effectType: 'damage_boost' | 'guaranteed_crit' | 'aoe_damage' | 'resource_refund';
    /** 效果值 */
    effectValue: number;
}

/** 连携触发结果 */
export interface IComboResult {
    ruleId: string;
    ruleName: string;
    effectType: string;
    effectValue: number;
}

export class ComboSystem {
    private static _rules: IComboRule[] = [];

    /** 注册连携规则 */
    static registerRule(rule: IComboRule): void {
        ComboSystem._rules.push(rule);
    }

    /** 注册默认规则（M1 墨剑客） */
    static registerDefaults(): void {
        ComboSystem._rules = [
            {
                id: 'ink_chain',
                name: '墨意连环',
                sequence: ['ink_splash', 'ink_slash'],
                description: '先墨染再泼墨斩，额外 30% 伤害',
                effectType: 'damage_boost',
                effectValue: 0.3,
            },
            {
                id: 'kill_frenzy',
                name: '杀意沸腾',
                sequence: ['ink_slash', 'ink_slash', 'ink_slash'],
                description: '连续三次泼墨斩，下次攻击必定暴击',
                effectType: 'guaranteed_crit',
                effectValue: 1.0,
            },
        ];
    }

    /**
     * 检查是否触发连携
     * @param entity 行动实体
     * @returns 触发的连携结果，或 null
     */
    static checkCombo(entity: ICombatEntity): IComboResult | null {
        const history = entity.actionHistory;
        if (history.length === 0) return null;

        for (const rule of ComboSystem._rules) {
            const seqLen = rule.sequence.length;
            if (history.length < seqLen) continue;

            // 检查最近 N 个技能是否匹配
            const recent = history.slice(-seqLen);
            let match = true;
            for (let i = 0; i < seqLen; i++) {
                if (recent[i] !== rule.sequence[i]) {
                    match = false;
                    break;
                }
            }

            if (match) {
                log.info(`Combo triggered: ${rule.name}`);
                EventBus.emit(GameEvents.COMBO_TRIGGER, entity.uid, rule.id);
                return {
                    ruleId: rule.id,
                    ruleName: rule.name,
                    effectType: rule.effectType,
                    effectValue: rule.effectValue,
                };
            }
        }

        return null;
    }

    /** 清空规则（测试用） */
    static clearRules(): void {
        ComboSystem._rules = [];
    }
}
