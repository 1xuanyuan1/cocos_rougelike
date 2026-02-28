/**
 * C-008: 基础技能效果实现
 * DamageEffect / HealEffect / ShieldEffect / ApplyBuffEffect
 */
import { SkillEffectRegistry, IEffectContext, IEffectResult } from '../SkillEffectRegistry';
import { DamageCalculator } from '../../combat/DamageCalculator';
import { EBuffType, EBuffStackPolicy } from '../../../data/enums/GameEnums';
import { IBuffInstance } from '../../../data/interfaces/CoreInterfaces';

/** 注册所有基础效果 */
export function registerBasicEffects(): void {

    // ========== 伤害效果 ==========
    SkillEffectRegistry.register('damage', (ctx: IEffectContext): IEffectResult => {
        const { caster, targets, params, rng } = ctx;
        const multiplier = params.multiplier ?? 1.0;
        const flatBonus = params.flatBonus ?? 0;

        // 墨染标记额外伤害
        let percentBonus = params.percentBonus ?? 0;
        if (params.bonusIfMarked && params.markId) {
            for (const target of targets) {
                if (target.buffs.some((b) => b.buffId === params.markId)) {
                    percentBonus += params.bonusIfMarked;
                }
            }
        }

        const targetResults = targets.map((target) => {
            const result = DamageCalculator.calculate({
                attacker: caster,
                defender: target,
                skillMultiplier: multiplier,
                flatBonus,
                percentBonus,
                rng,
            });
            DamageCalculator.applyDamage(target, result);

            return {
                targetUid: target.uid,
                damage: result.finalDamage,
                isDodged: result.isDodged,
                isCrit: result.isCrit,
            };
        });

        return { effectId: 'damage', targetResults };
    });

    // ========== 治疗效果 ==========
    SkillEffectRegistry.register('heal', (ctx: IEffectContext): IEffectResult => {
        const { targets, params } = ctx;
        const value = params.value ?? 0;
        const percentHeal = params.percentMaxHp ?? 0; // 按最大生命百分比治疗

        const targetResults = targets.map((target) => {
            const healAmount = value + Math.floor(target.maxHp * percentHeal);
            const actual = DamageCalculator.applyHeal(target, healAmount);
            return {
                targetUid: target.uid,
                healing: actual,
            };
        });

        return { effectId: 'heal', targetResults };
    });

    // ========== 护盾效果 ==========
    SkillEffectRegistry.register('shield', (ctx: IEffectContext): IEffectResult => {
        const { targets, params } = ctx;
        const value = params.value ?? 0;

        // 默认给施法者自己
        const shieldTargets = targets.length > 0 ? targets : [ctx.caster];

        const targetResults = shieldTargets.map((target) => {
            DamageCalculator.applyShield(target, value);
            return {
                targetUid: target.uid,
                shieldApplied: value,
            };
        });

        return { effectId: 'shield', targetResults };
    });

    // ========== 施加 Buff 效果 ==========
    SkillEffectRegistry.register('apply_buff', (ctx: IEffectContext): IEffectResult => {
        const { caster, targets, params } = ctx;
        const buffId = params.buffId as string;
        const duration = params.duration ?? 3;
        const stacks = params.stacks ?? 1;
        const value = params.value ?? 0;
        const buffType = params.type ?? EBuffType.MARK;
        const stackPolicy = params.stackPolicy ?? EBuffStackPolicy.REFRESH;
        const affectedStat = params.affectedStat;

        const targetResults = targets.map((target) => {
            const existingBuff = target.buffs.find((b) => b.buffId === buffId);

            if (existingBuff) {
                switch (stackPolicy) {
                    case EBuffStackPolicy.REFRESH:
                        existingBuff.remainingTurns = duration;
                        break;
                    case EBuffStackPolicy.STACK:
                        existingBuff.stacks = Math.min(
                            existingBuff.stacks + stacks,
                            params.maxStacks ?? 99
                        );
                        existingBuff.remainingTurns = duration;
                        break;
                    case EBuffStackPolicy.INDEPENDENT:
                        // 独立添加新实例
                        target.buffs.push({
                            buffId,
                            sourceUid: caster.uid,
                            instanceId: `${buffId}_${Date.now()}`,
                            remainingTurns: duration,
                            stacks,
                            type: buffType as EBuffType,
                            stackPolicy: stackPolicy as EBuffStackPolicy,
                            value,
                            affectedStat,
                        });
                        break;
                }
            } else {
                target.buffs.push({
                    buffId,
                    sourceUid: caster.uid,
                    instanceId: `${buffId}_${Date.now()}`,
                    remainingTurns: duration,
                    stacks,
                    type: buffType as EBuffType,
                    stackPolicy: stackPolicy as EBuffStackPolicy,
                    value,
                    affectedStat,
                });
            }

            return {
                targetUid: target.uid,
                buffApplied: buffId,
            };
        });

        return { effectId: 'apply_buff', targetResults };
    });
}
