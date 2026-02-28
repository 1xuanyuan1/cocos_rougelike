/**
 * C-010: Buff 系统核心
 * addBuff / removeBuff / tickBuffs / getAttrModifier
 */
import { ICombatEntity, IBuffInstance } from '../../data/interfaces/CoreInterfaces';
import { EBuffType, EBuffStackPolicy } from '../../data/enums/GameEnums';
import { ICfgBuff } from '../../data/interfaces/ConfigInterfaces';
import { EventBus } from '../../framework/EventBus';
import { GameEvents } from '../../framework/GameEvents';
import { Logger } from '../../framework/Logger';

const log = Logger.create('BuffSys');

export class BuffSystem {
    /** 添加 Buff */
    static addBuff(entity: ICombatEntity, cfg: ICfgBuff, sourceUid: string): void {
        const existing = entity.buffs.find((b) => b.buffId === cfg.id);

        if (existing) {
            switch (cfg.stackPolicy) {
                case EBuffStackPolicy.REFRESH:
                    existing.remainingTurns = cfg.duration;
                    log.debug(`Buff refreshed: ${cfg.name} on ${entity.name}`);
                    break;
                case EBuffStackPolicy.STACK:
                    existing.stacks = Math.min(existing.stacks + 1, cfg.maxStacks);
                    existing.remainingTurns = cfg.duration;
                    log.debug(`Buff stacked: ${cfg.name} x${existing.stacks} on ${entity.name}`);
                    EventBus.emit(GameEvents.BUFF_STACKED, entity.uid, cfg.id, existing.stacks);
                    break;
                case EBuffStackPolicy.INDEPENDENT:
                    entity.buffs.push(BuffSystem._createInstance(cfg, sourceUid));
                    log.debug(`Buff independent add: ${cfg.name} on ${entity.name}`);
                    break;
            }
        } else {
            entity.buffs.push(BuffSystem._createInstance(cfg, sourceUid));
            log.debug(`Buff applied: ${cfg.name} on ${entity.name}`);
        }

        EventBus.emit(GameEvents.BUFF_APPLIED, entity.uid, cfg.id);
    }

    /** 移除 Buff */
    static removeBuff(entity: ICombatEntity, buffId: string): void {
        const idx = entity.buffs.findIndex((b) => b.buffId === buffId);
        if (idx >= 0) {
            entity.buffs.splice(idx, 1);
            EventBus.emit(GameEvents.BUFF_REMOVED, entity.uid, buffId);
            log.debug(`Buff removed: ${buffId} from ${entity.name}`);
        }
    }

    /** 移除指定实例 */
    static removeBuffByInstance(entity: ICombatEntity, instanceId: string): void {
        const idx = entity.buffs.findIndex((b) => b.instanceId === instanceId);
        if (idx >= 0) {
            const removed = entity.buffs.splice(idx, 1)[0];
            EventBus.emit(GameEvents.BUFF_REMOVED, entity.uid, removed.buffId);
        }
    }

    /**
     * 回合 Tick（回合开始或结束时调用）
     * @param phase 'start' = 回合开始 tick, 'end' = 回合结束 tick
     * @returns DOT/HOT 造成的伤害/治疗数值
     */
    static tickBuffs(entity: ICombatEntity, phase: 'start' | 'end'): { dotDamage: number; hotHeal: number } {
        let dotDamage = 0;
        let hotHeal = 0;
        const toRemove: string[] = [];

        for (const buff of entity.buffs) {
            // HOT 在回合开始触发
            if (phase === 'start' && buff.type === EBuffType.HOT) {
                const heal = buff.value * buff.stacks;
                entity.hp = Math.min(entity.hp + heal, entity.maxHp);
                hotHeal += heal;
                EventBus.emit(GameEvents.BUFF_TICK, entity.uid, buff.buffId, 'hot', heal);
            }

            // DOT 在回合结束触发
            if (phase === 'end' && buff.type === EBuffType.DOT) {
                const dmg = buff.value * buff.stacks;
                entity.hp = Math.max(0, entity.hp - dmg);
                dotDamage += dmg;
                if (entity.hp <= 0) entity.isAlive = false;
                EventBus.emit(GameEvents.BUFF_TICK, entity.uid, buff.buffId, 'dot', dmg);
            }

            // 减少持续时间（在结束阶段减）
            if (phase === 'end') {
                buff.remainingTurns--;
                if (buff.remainingTurns <= 0) {
                    toRemove.push(buff.instanceId);
                }
            }
        }

        // 移除到期 Buff
        for (const instanceId of toRemove) {
            BuffSystem.removeBuffByInstance(entity, instanceId);
        }

        return { dotDamage, hotHeal };
    }

    /** 获取属性加成倍率 */
    static getAttrModifier(entity: ICombatEntity, stat: string): number {
        let totalPercent = 0;
        for (const buff of entity.buffs) {
            if (buff.type === EBuffType.STAT_MODIFIER && buff.affectedStat === stat) {
                totalPercent += buff.value * buff.stacks;
            }
        }
        return totalPercent; // 百分比加成，如 0.2 = 20%
    }

    /** 获取速度修正值 */
    static getSpdModifier(entity: ICombatEntity): number {
        return BuffSystem.getAttrModifier(entity, 'spd');
    }

    /** 是否有指定 Buff */
    static hasBuff(entity: ICombatEntity, buffId: string): boolean {
        return entity.buffs.some((b) => b.buffId === buffId);
    }

    /** 是否被眩晕 */
    static isStunned(entity: ICombatEntity): boolean {
        return entity.buffs.some((b) => b.type === EBuffType.STUN);
    }

    /** 清除所有 Buff */
    static clearAll(entity: ICombatEntity): void {
        entity.buffs.length = 0;
    }

    private static _createInstance(cfg: ICfgBuff, sourceUid: string): IBuffInstance {
        return {
            buffId: cfg.id,
            sourceUid,
            instanceId: `${cfg.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            remainingTurns: cfg.duration,
            stacks: 1,
            type: cfg.type as EBuffType,
            stackPolicy: cfg.stackPolicy as EBuffStackPolicy,
            value: cfg.value,
            affectedStat: cfg.affectedStat,
        };
    }
}
