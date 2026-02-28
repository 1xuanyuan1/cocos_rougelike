/**
 * C-007: 技能效果注册表
 * 注册/执行效果的中央注册表
 */
import { ICombatEntity } from '../../data/interfaces/CoreInterfaces';
import { SeededRandom } from '../config/RandomManager';
import { Logger } from '../../framework/Logger';

/** 技能效果上下文 */
export interface IEffectContext {
    caster: ICombatEntity;
    targets: ICombatEntity[];
    params: Record<string, any>;
    rng: SeededRandom;
    /** 所有参战实体（用于 AOE 等查找） */
    allEntities: ICombatEntity[];
}

/** 技能效果结果 */
export interface IEffectResult {
    effectId: string;
    targetResults: {
        targetUid: string;
        damage?: number;
        healing?: number;
        shieldApplied?: number;
        buffApplied?: string;
        buffRemoved?: string;
        isDodged?: boolean;
        isCrit?: boolean;
    }[];
}

/** 效果处理函数 */
export type EffectHandler = (ctx: IEffectContext) => IEffectResult;

const log = Logger.create('EffectReg');

export class SkillEffectRegistry {
    private static _handlers: Map<string, EffectHandler> = new Map();

    /** 注册效果处理器 */
    static register(effectId: string, handler: EffectHandler): void {
        SkillEffectRegistry._handlers.set(effectId, handler);
        log.debug(`Effect registered: ${effectId}`);
    }

    /** 执行效果 */
    static execute(effectId: string, ctx: IEffectContext): IEffectResult | null {
        const handler = SkillEffectRegistry._handlers.get(effectId);
        if (!handler) {
            log.warn(`Effect not found: ${effectId}`);
            return null;
        }
        return handler(ctx);
    }

    /** 检查效果是否已注册 */
    static has(effectId: string): boolean {
        return SkillEffectRegistry._handlers.has(effectId);
    }

    /** 清空（测试用） */
    static clear(): void {
        SkillEffectRegistry._handlers.clear();
    }
}
