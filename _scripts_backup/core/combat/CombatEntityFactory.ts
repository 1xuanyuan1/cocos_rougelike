/**
 * C-002: 战斗实体工厂
 * 从配置表创建运行时 ICombatEntity
 */
import { ICombatEntity } from '../../data/interfaces/CoreInterfaces';
import { ICfgEnemy, ICfgProfession } from '../../data/interfaces/ConfigInterfaces';
import { EFaction, EEnemyTier, EEquipSlot, EElement, EResourceType } from '../../data/enums/GameEnums';

let _uidCounter = 0;

function generateUid(): string {
    return `e_${++_uidCounter}_${Date.now().toString(36)}`;
}

export class CombatEntityFactory {
    /** 从敌人配置创建敌人实体 */
    static createEnemy(cfg: ICfgEnemy, level: number = 1): ICombatEntity {
        const lvlBonus = level - 1;
        return {
            uid: generateUid(),
            configId: cfg.id,
            name: cfg.name,
            faction: EFaction.ENEMY,
            element: cfg.element as EElement,
            tier: cfg.tier as EEnemyTier,

            hp: Math.floor(cfg.baseHp + cfg.hpGrowth * lvlBonus),
            maxHp: Math.floor(cfg.baseHp + cfg.hpGrowth * lvlBonus),
            atk: Math.floor(cfg.baseAtk + cfg.atkGrowth * lvlBonus),
            def: Math.floor(cfg.baseDef + cfg.defGrowth * lvlBonus),
            spd: cfg.baseSpd,
            critRate: cfg.critRate,
            critDmg: cfg.critDmg,
            dodgeRate: cfg.dodgeRate,
            shield: 0,

            isAlive: true,
            buffs: [],
            skillCooldowns: new Map(),
            actionHistory: [],
        };
    }

    /** 从职业配置创建玩家实体 */
    static createPlayer(cfg: ICfgProfession, level: number = 1): ICombatEntity {
        const lvlBonus = level - 1;
        return {
            uid: generateUid(),
            configId: cfg.id,
            name: cfg.name,
            faction: EFaction.PLAYER,
            element: cfg.element as EElement,

            hp: Math.floor(cfg.baseHp + cfg.hpGrowth * lvlBonus),
            maxHp: Math.floor(cfg.baseHp + cfg.hpGrowth * lvlBonus),
            atk: Math.floor(cfg.baseAtk + cfg.atkGrowth * lvlBonus),
            def: Math.floor(cfg.baseDef + cfg.defGrowth * lvlBonus),
            spd: Math.floor(cfg.baseSpd + cfg.spdGrowth * lvlBonus),
            critRate: cfg.baseCritRate,
            critDmg: cfg.baseCritDmg,
            dodgeRate: cfg.baseDodgeRate,
            shield: 0,

            resource: cfg.baseResource,
            maxResource: cfg.baseResource,
            resourceType: cfg.resourceType as EResourceType,

            isAlive: true,
            buffs: [],
            skillCooldowns: new Map(),
            actionHistory: [],
            equipment: new Map([
                [EEquipSlot.WEAPON, null],
                [EEquipSlot.HEAD, null],
                [EEquipSlot.BODY, null],
                [EEquipSlot.LEGS, null],
                [EEquipSlot.ACCESSORY_1, null],
                [EEquipSlot.ACCESSORY_2, null],
            ]),
        };
    }

    /** 重置 UID 计数器（测试用） */
    static resetUidCounter(): void {
        _uidCounter = 0;
    }
}
