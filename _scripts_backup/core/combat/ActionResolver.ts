/**
 * C-005: 行动排序
 * 按速度降序排列，同速优先级：玩家 > 精英 > 普通
 */
import { ICombatEntity } from '../../data/interfaces/CoreInterfaces';
import { EFaction, EEnemyTier } from '../../data/enums/GameEnums';

export class ActionResolver {
    /**
     * 生成行动队列
     * @param entities 全部参战实体
     * @returns 按行动顺序排列的实体 UID 数组
     */
    static resolveOrder(entities: ICombatEntity[]): string[] {
        const alive = entities.filter((e) => e.isAlive);

        alive.sort((a, b) => {
            // 速度降序
            if (a.spd !== b.spd) {
                return b.spd - a.spd;
            }
            // 同速：按优先级
            return ActionResolver._getPriority(a) - ActionResolver._getPriority(b);
        });

        return alive.map((e) => e.uid);
    }

    /** 获取实体优先级（数值越小越优先） */
    private static _getPriority(entity: ICombatEntity): number {
        if (entity.faction === EFaction.PLAYER) return 0;
        if (entity.tier === EEnemyTier.BOSS) return 1;
        if (entity.tier === EEnemyTier.ELITE) return 2;
        return 3; // 普通敌人
    }
}
