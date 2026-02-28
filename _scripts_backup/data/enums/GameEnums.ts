/**
 * D-001: 全局枚举定义
 * 覆盖 GDD + 技术文档中所有枚举类型
 */

/** 五行属性 */
export enum EElement {
    NONE = 'none',
    METAL = 'metal',   // 金
    WOOD = 'wood',     // 木
    WATER = 'water',   // 水
    FIRE = 'fire',     // 火
    EARTH = 'earth',   // 土
}

/** 房间类型 */
export enum ERoomType {
    NORMAL_COMBAT = 'normal_combat',   // 普通战斗
    ELITE_COMBAT = 'elite_combat',     // 精英战斗
    BOSS = 'boss',                     // Boss
    EVENT = 'event',                   // 随机事件
    SHOP = 'shop',                     // 商店
    REST = 'rest',                     // 休息
    TREASURE = 'treasure',             // 宝藏
    HIDDEN = 'hidden',                 // 隐藏房间
    START = 'start',                   // 起点
}

/** 轮回状态 */
export enum ERunState {
    IDLE = 'idle',
    PREPARING = 'preparing',
    EXPLORING = 'exploring',
    IN_ROOM = 'in_room',
    SETTLING = 'settling',
}

/** 战斗状态 */
export enum ECombatState {
    COMBAT_INIT = 'combat_init',
    TURN_START = 'turn_start',
    BUFF_TICK = 'buff_tick',
    ACTION_SORT = 'action_sort',
    WAIT_INPUT = 'wait_input',
    EXEC_ACTION = 'exec_action',
    CHECK_DEATH = 'check_death',
    TURN_END = 'turn_end',
    COMBAT_END = 'combat_end',
}

/** 技能类型 */
export enum ESkillType {
    ATTACK = 'attack',       // 攻击
    DEFENSE = 'defense',     // 防御
    BUFF = 'buff',           // 增益
    DEBUFF = 'debuff',       // 减益
    HEAL = 'heal',           // 治疗
    SUMMON = 'summon',       // 召唤
    CONTROL = 'control',     // 控制
    PASSIVE = 'passive',     // 被动
}

/** 技能目标类型 */
export enum ETargetType {
    SELF = 'self',
    SINGLE_ENEMY = 'single_enemy',
    ALL_ENEMIES = 'all_enemies',
    RANDOM_ENEMY = 'random_enemy',
    SINGLE_ALLY = 'single_ally',
    ALL_ALLIES = 'all_allies',
}

/** 敌人意图类型 */
export enum EIntentType {
    ATTACK = 'attack',
    DEFEND = 'defend',
    BUFF_SELF = 'buff_self',
    DEBUFF_PLAYER = 'debuff_player',
    SUMMON = 'summon',
    HEAL_SELF = 'heal_self',
    CHARGE = 'charge',       // 蓄力
    UNKNOWN = 'unknown',
}

/** Buff 类型 */
export enum EBuffType {
    DOT = 'dot',                   // 持续伤害
    HOT = 'hot',                   // 持续治疗
    STAT_MODIFIER = 'stat_modifier', // 属性修改
    SHIELD = 'shield',             // 护盾
    STUN = 'stun',                 // 眩晕
    SLOW = 'slow',                 // 减速
    MARK = 'mark',                 // 标记
    IMMUNITY = 'immunity',         // 免疫
}

/** Buff 叠加策略 */
export enum EBuffStackPolicy {
    REFRESH = 'refresh',           // 刷新持续时间
    STACK = 'stack',               // 叠加层数
    INDEPENDENT = 'independent',   // 独立共存
}

/** 装备栏位 */
export enum EEquipSlot {
    WEAPON = 'weapon',       // 武器
    HEAD = 'head',           // 头部
    BODY = 'body',           // 身体
    LEGS = 'legs',           // 腿部
    ACCESSORY_1 = 'acc_1',  // 饰品 1
    ACCESSORY_2 = 'acc_2',  // 饰品 2
}

/** 物品品质 */
export enum EItemQuality {
    COMMON = 'common',         // 凡品
    UNCOMMON = 'uncommon',     // 良品
    RARE = 'rare',             // 珍品
    EPIC = 'epic',             // 极品
    LEGENDARY = 'legendary',   // 仙品
}

/** 物品类型 */
export enum EItemType {
    CONSUMABLE = 'consumable',     // 消耗品
    EQUIPMENT = 'equipment',       // 装备
    MATERIAL = 'material',         // 材料
    RELIC = 'relic',               // 遗物
}

/** 职业 */
export enum EProfession {
    INK_SWORDSMAN = 'ink_swordsman',       // 墨剑客
    PAPER_CRANE = 'paper_crane',           // 纸鹤师
    MURAL_PRIESTESS = 'mural_priestess',   // 壁画祭司
    SHADOW_ASSASSIN = 'shadow_assassin',   // 影刺客
    SAMSARA_GUARD = 'samsara_guard',       // 轮回守卫（隐藏）
    SOUL_DEVOURER = 'soul_devourer',       // 噬魂使（隐藏）
}

/** 资源类型（职业战斗资源） */
export enum EResourceType {
    INK = 'ink',           // 墨气（墨剑客）
    PAPER = 'paper',       // 灵纸（纸鹤师）
    MANA = 'mana',         // 灵力（壁画祭司）
    SHADOW = 'shadow',     // 影能（影刺客）
}

/** 敌人等级 */
export enum EEnemyTier {
    NORMAL = 'normal',
    ELITE = 'elite',
    BOSS = 'boss',
}

/** 行动类型 */
export enum EActionType {
    NORMAL_ATTACK = 'normal_attack',
    SKILL = 'skill',
    DEFEND = 'defend',
    USE_ITEM = 'use_item',
    SKIP = 'skip',
}

/** 战斗阵营 */
export enum EFaction {
    PLAYER = 'player',
    ENEMY = 'enemy',
}

/** 难度等级 */
export enum EDifficulty {
    NORMAL = 'normal',
    HARD = 'hard',
    NIGHTMARE = 'nightmare',
    HELL = 'hell',
}
