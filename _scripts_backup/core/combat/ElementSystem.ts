/**
 * C-003: 五行相克系统
 * 金克木 木克土 土克水 水克火 火克金
 * 克制 1.3x / 被克 0.85x / 同属性 1.0x / 无属性 1.0x
 */
import { EElement } from '../../data/enums/GameEnums';

const OVERCOME_MULTIPLIER = 1.3;
const RESISTED_MULTIPLIER = 0.85;

/** 五行相克映射：key 克 value */
const OVERCOME_MAP: Record<string, string> = {
    [EElement.METAL]: EElement.WOOD,
    [EElement.WOOD]: EElement.EARTH,
    [EElement.EARTH]: EElement.WATER,
    [EElement.WATER]: EElement.FIRE,
    [EElement.FIRE]: EElement.METAL,
};

export class ElementSystem {
    /**
     * 获取伤害倍率
     * @param attackerElement 攻击方五行
     * @param defenderElement 防御方五行
     * @returns 伤害倍率
     */
    static getMultiplier(attackerElement: EElement, defenderElement: EElement): number {
        if (attackerElement === EElement.NONE || defenderElement === EElement.NONE) {
            return 1.0;
        }
        if (attackerElement === defenderElement) {
            return 1.0;
        }
        if (OVERCOME_MAP[attackerElement] === defenderElement) {
            return OVERCOME_MULTIPLIER; // 克制
        }
        if (OVERCOME_MAP[defenderElement] === attackerElement) {
            return RESISTED_MULTIPLIER; // 被克
        }
        return 1.0; // 无关系
    }

    /** 获取克制关系描述 */
    static getRelation(a: EElement, b: EElement): 'overcome' | 'resisted' | 'neutral' | 'same' {
        if (a === EElement.NONE || b === EElement.NONE) return 'neutral';
        if (a === b) return 'same';
        if (OVERCOME_MAP[a] === b) return 'overcome';
        if (OVERCOME_MAP[b] === a) return 'resisted';
        return 'neutral';
    }
}
