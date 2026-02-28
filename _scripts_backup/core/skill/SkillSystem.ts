/**
 * C-009: 技能系统核心
 * castSkill：资源扣除 → 冷却设置 → 历史记录 → 效果链执行 → 返回结果
 */
import { ICombatEntity, ISkillResult, ISkillTargetResult } from '../../data/interfaces/CoreInterfaces';
import { ICfgSkill, ISkillEffectDef, IEffectCondition } from '../../data/interfaces/ConfigInterfaces';
import { SkillEffectRegistry, IEffectContext, IEffectResult } from './SkillEffectRegistry';
import { SeededRandom } from '../config/RandomManager';
import { EventBus } from '../../framework/EventBus';
import { GameEvents } from '../../framework/GameEvents';
import { Logger } from '../../framework/Logger';

const log = Logger.create('SkillSys');

export class SkillSystem {
    /**
     * 释放技能
     */
    static castSkill(
        caster: ICombatEntity,
        skill: ICfgSkill,
        targets: ICombatEntity[],
        allEntities: ICombatEntity[],
        rng: SeededRandom,
        skillLevel: number = 1,
    ): ISkillResult | null {
        // 1. 检查资源
        if (caster.resource !== undefined && caster.resource < skill.resourceCost) {
            log.warn(`${caster.name} 资源不足: ${caster.resource}/${skill.resourceCost}`);
            return null;
        }

        // 2. 检查冷却
        const cd = caster.skillCooldowns.get(skill.id) ?? 0;
        if (cd > 0) {
            log.warn(`${caster.name} 技能冷却中: ${skill.id} (${cd} turns)`);
            return null;
        }

        // 3. 扣除资源
        if (caster.resource !== undefined) {
            caster.resource -= skill.resourceCost;
        }

        // 4. 设置冷却
        if (skill.cooldown > 0) {
            caster.skillCooldowns.set(skill.id, skill.cooldown);
        }

        // 5. 记录历史
        caster.actionHistory.push(skill.id);
        if (caster.actionHistory.length > 20) {
            caster.actionHistory.shift();
        }

        // 6. 获取当前等级的效果链
        const levelIdx = Math.min(skillLevel - 1, skill.levels.length - 1);
        const levelData = skill.levels[levelIdx];
        if (!levelData) {
            log.error(`Skill ${skill.id} has no level ${skillLevel}`);
            return null;
        }

        // 7. 执行效果链
        const allTargetResults = new Map<string, ISkillTargetResult>();
        let comboTriggered: string | null = null;

        for (const effectDef of levelData.effects) {
            // 条件检查
            if (effectDef.condition && !SkillSystem._checkCondition(effectDef.condition, caster, targets, rng)) {
                continue;
            }

            const ctx: IEffectContext = {
                caster,
                targets,
                params: effectDef.params,
                rng,
                allEntities,
            };

            const result = SkillEffectRegistry.execute(effectDef.effectId, ctx);
            if (result) {
                // 合并目标结果
                for (const tr of result.targetResults) {
                    const existing = allTargetResults.get(tr.targetUid) || {
                        targetUid: tr.targetUid,
                        buffsApplied: [],
                        buffsRemoved: [],
                    };

                    if (tr.damage !== undefined) {
                        existing.damage = existing.damage ?? { rawDamage: 0, finalDamage: 0, isCrit: false, isDodged: false, elementMultiplier: 1, shieldAbsorbed: 0, overkill: 0 };
                        existing.damage.finalDamage += tr.damage;
                        if (tr.isCrit) existing.damage.isCrit = true;
                        if (tr.isDodged) existing.damage.isDodged = true;
                    }
                    if (tr.healing !== undefined) {
                        existing.healing = (existing.healing ?? 0) + tr.healing;
                    }
                    if (tr.shieldApplied !== undefined) {
                        existing.shieldApplied = (existing.shieldApplied ?? 0) + tr.shieldApplied;
                    }
                    if (tr.buffApplied) {
                        existing.buffsApplied!.push(tr.buffApplied);
                    }
                    if (tr.buffRemoved) {
                        existing.buffsRemoved!.push(tr.buffRemoved);
                    }

                    allTargetResults.set(tr.targetUid, existing);
                }
            }
        }

        const skillResult: ISkillResult = {
            skillId: skill.id,
            casterUid: caster.uid,
            targets: Array.from(allTargetResults.values()),
            comboTriggered,
        };

        // 发事件
        EventBus.emit(GameEvents.SKILL_CAST, skillResult);

        log.debug(`${caster.name} cast ${skill.name} → ${targets.map(t => t.name).join(', ')}`);
        return skillResult;
    }

    /** 回合结束时减少所有技能冷却 */
    static tickCooldowns(entity: ICombatEntity): void {
        entity.skillCooldowns.forEach((cd, skillId) => {
            if (cd > 0) {
                entity.skillCooldowns.set(skillId, cd - 1);
            }
            if (cd - 1 <= 0) {
                entity.skillCooldowns.delete(skillId);
            }
        });
    }

    /** 资源回复（每回合开始） */
    static regenResource(entity: ICombatEntity, amount: number): void {
        if (entity.resource !== undefined && entity.maxResource !== undefined) {
            entity.resource = Math.min(entity.resource + amount, entity.maxResource);
        }
    }

    /** 条件检查 */
    private static _checkCondition(
        condition: IEffectCondition,
        caster: ICombatEntity,
        targets: ICombatEntity[],
        rng: SeededRandom,
    ): boolean {
        switch (condition.type) {
            case 'always':
                return true;
            case 'hp_below':
                return caster.hp / caster.maxHp < condition.value;
            case 'hp_above':
                return caster.hp / caster.maxHp > condition.value;
            case 'has_buff':
                return targets.some((t) => t.buffs.some((b) => b.buffId === condition.value));
            case 'no_buff':
                return targets.every((t) => !t.buffs.some((b) => b.buffId === condition.value));
            case 'random':
                return rng.chance(condition.value);
            default:
                return true;
        }
    }
}
