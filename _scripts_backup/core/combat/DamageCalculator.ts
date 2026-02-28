/**
 * C-004: 伤害计算器
 * 完整伤害公式：闪避判定 → 基础伤害 → 防御减伤 → 五行倍率 → 暴击 → 护盾吸收
 */
import { ICombatEntity, IDamageResult } from '../../data/interfaces/CoreInterfaces';
import { EElement } from '../../data/enums/GameEnums';
import { ElementSystem } from './ElementSystem';
import { SeededRandom } from '../config/RandomManager';

export interface IDamageParams {
    attacker: ICombatEntity;
    defender: ICombatEntity;
    skillMultiplier: number;
    /** 额外固定伤害加成 */
    flatBonus?: number;
    /** 额外百分比加成（如墨染标记） */
    percentBonus?: number;
    /** 是否可暴击 */
    canCrit?: boolean;
    /** 是否可闪避 */
    canDodge?: boolean;
    /** 蓄力倍率 */
    chargeMultiplier?: number;
    /** 随机数生成器 */
    rng: SeededRandom;
}

export class DamageCalculator {
    /**
     * 计算伤害
     */
    static calculate(params: IDamageParams): IDamageResult {
        const {
            attacker, defender, skillMultiplier,
            flatBonus = 0, percentBonus = 0,
            canCrit = true, canDodge = true,
            chargeMultiplier = 1.0, rng,
        } = params;

        // 1. 闪避判定
        if (canDodge && rng.chance(defender.dodgeRate)) {
            return {
                rawDamage: 0,
                finalDamage: 0,
                isCrit: false,
                isDodged: true,
                elementMultiplier: 1.0,
                shieldAbsorbed: 0,
                overkill: 0,
            };
        }

        // 2. 基础伤害 = ATK * 技能倍率
        let rawDamage = attacker.atk * skillMultiplier;

        // 3. 额外加成
        rawDamage += flatBonus;
        rawDamage *= (1 + percentBonus);

        // 4. 蓄力加成
        rawDamage *= chargeMultiplier;

        // 5. 防御减伤：DEF / (DEF + 100)
        const defReduction = defender.def / (defender.def + 100);
        let finalDamage = rawDamage * (1 - defReduction);

        // 6. 五行克制倍率
        const elementMultiplier = ElementSystem.getMultiplier(
            attacker.element,
            defender.element
        );
        finalDamage *= elementMultiplier;

        // 7. 暴击判定
        let isCrit = false;
        if (canCrit && rng.chance(attacker.critRate)) {
            isCrit = true;
            finalDamage *= attacker.critDmg;
        }

        // 8. 随机浮动 ±5%
        const randomFactor = rng.floatBetween(0.95, 1.05);
        finalDamage *= randomFactor;

        // 取整（至少 1 点伤害）
        finalDamage = Math.max(1, Math.floor(finalDamage));
        rawDamage = Math.floor(rawDamage);

        // 9. 护盾吸收
        let shieldAbsorbed = 0;
        if (defender.shield > 0) {
            shieldAbsorbed = Math.min(defender.shield, finalDamage);
            finalDamage -= shieldAbsorbed;
        }

        // 10. 计算超杀
        const overkill = Math.max(0, finalDamage - defender.hp);

        return {
            rawDamage,
            finalDamage,
            isCrit,
            isDodged: false,
            elementMultiplier,
            shieldAbsorbed,
            overkill,
        };
    }

    /** 应用伤害到实体 */
    static applyDamage(entity: ICombatEntity, result: IDamageResult): void {
        if (result.isDodged) return;

        // 扣护盾
        entity.shield = Math.max(0, entity.shield - result.shieldAbsorbed);
        // 扣血
        entity.hp = Math.max(0, entity.hp - result.finalDamage);
        // 判死
        if (entity.hp <= 0) {
            entity.isAlive = false;
        }
    }

    /** 应用治疗到实体 */
    static applyHeal(entity: ICombatEntity, amount: number): number {
        const actual = Math.min(amount, entity.maxHp - entity.hp);
        entity.hp += actual;
        return actual;
    }

    /** 应用护盾到实体 */
    static applyShield(entity: ICombatEntity, amount: number): void {
        entity.shield += amount;
    }
}
