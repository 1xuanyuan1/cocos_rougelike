/**
 * C-014: 普通攻击 + 防御行动
 */
import { ICombatEntity, IDamageResult } from '../../data/interfaces/CoreInterfaces';
import { DamageCalculator } from './DamageCalculator';
import { SeededRandom } from '../config/RandomManager';
import { EventBus } from '../../framework/EventBus';
import { GameEvents } from '../../framework/GameEvents';

export class BasicActions {
    /** 普通攻击：100% ATK，单体 */
    static normalAttack(attacker: ICombatEntity, target: ICombatEntity, rng: SeededRandom): IDamageResult {
        const result = DamageCalculator.calculate({
            attacker,
            defender: target,
            skillMultiplier: 1.0,
            rng,
        });
        DamageCalculator.applyDamage(target, result);

        attacker.actionHistory.push('normal_attack');
        if (attacker.actionHistory.length > 20) attacker.actionHistory.shift();

        EventBus.emit(GameEvents.ENTITY_DAMAGED, target.uid, result);
        return result;
    }

    /** 防御：标记当前回合受到伤害减半 */
    static defend(entity: ICombatEntity): void {
        // 通过临时 Buff 实现，受到伤害时检查
        entity.buffs.push({
            buffId: '__defend__',
            sourceUid: entity.uid,
            instanceId: `defend_${Date.now()}`,
            remainingTurns: 1,
            stacks: 1,
            type: 'stat_modifier' as any,
            stackPolicy: 'refresh' as any,
            value: 1.0, // def +100% (翻倍)
            affectedStat: 'def',
        });

        entity.actionHistory.push('defend');
        if (entity.actionHistory.length > 20) entity.actionHistory.shift();
    }

    /** 检查并移除防御状态（回合结束时调用） */
    static clearDefendBuff(entity: ICombatEntity): void {
        const idx = entity.buffs.findIndex((b) => b.buffId === '__defend__');
        if (idx >= 0) {
            entity.buffs.splice(idx, 1);
        }
    }
}
