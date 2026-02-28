/**
 * C-011: 基础 Buff 效果
 * DOT / HOT / StatModifier 的效果逻辑已内置在 BuffSystem.tickBuffs 中
 * 此文件提供 Buff 配置的便捷创建工厂
 */
import { ICfgBuff } from '../../data/interfaces/ConfigInterfaces';
import { EBuffType, EBuffStackPolicy } from '../../data/enums/GameEnums';

/** Buff 配置工厂 */
export class BuffFactory {
    /** 创建 DOT Buff 配置 */
    static createDOT(id: string, name: string, damage: number, duration: number, maxStacks: number = 5): ICfgBuff {
        return {
            id,
            name,
            description: `每回合结束受到 ${damage} 点伤害，持续 ${duration} 回合。`,
            type: EBuffType.DOT,
            stackPolicy: EBuffStackPolicy.STACK,
            maxStacks,
            duration,
            value: damage,
            isDebuff: true,
        };
    }

    /** 创建 HOT Buff 配置 */
    static createHOT(id: string, name: string, heal: number, duration: number): ICfgBuff {
        return {
            id,
            name,
            description: `每回合开始恢复 ${heal} 点生命，持续 ${duration} 回合。`,
            type: EBuffType.HOT,
            stackPolicy: EBuffStackPolicy.REFRESH,
            maxStacks: 1,
            duration,
            value: heal,
            isDebuff: false,
        };
    }

    /** 创建属性修改 Buff 配置 */
    static createStatModifier(
        id: string, name: string, stat: string,
        percent: number, duration: number, isDebuff: boolean = false,
    ): ICfgBuff {
        const sign = percent >= 0 ? '+' : '';
        return {
            id,
            name,
            description: `${stat} ${sign}${Math.round(percent * 100)}%，持续 ${duration} 回合。`,
            type: EBuffType.STAT_MODIFIER,
            stackPolicy: EBuffStackPolicy.REFRESH,
            maxStacks: 1,
            duration,
            value: percent,
            affectedStat: stat,
            isDebuff,
        };
    }
}
