/**
 * D-002: 核心运行时接口定义
 */
import {
    EElement, ERoomType, ERunState, ECombatState, ESkillType, ETargetType,
    EIntentType, EBuffType, EBuffStackPolicy, EEquipSlot, EItemQuality,
    EItemType, EProfession, EResourceType, EEnemyTier, EActionType, EFaction,
} from '../enums/GameEnums';

// ========== 战斗实体 ==========

/** 战斗中的角色/敌人运行时数据 */
export interface ICombatEntity {
    /** 全局唯一 ID */
    uid: string;
    /** 配置 ID（对应 enemy/profession 配置表 ID） */
    configId: string;
    /** 显示名称 */
    name: string;
    /** 阵营 */
    faction: EFaction;
    /** 五行属性 */
    element: EElement;
    /** 敌人等级（仅敌人） */
    tier?: EEnemyTier;

    // --- 基础属性 ---
    hp: number;
    maxHp: number;
    atk: number;
    def: number;
    spd: number;
    critRate: number;     // 暴击率 0~1
    critDmg: number;      // 暴击倍率，如 1.5
    dodgeRate: number;     // 闪避率 0~1
    shield: number;        // 当前护盾值

    // --- 职业资源（仅玩家） ---
    resource?: number;
    maxResource?: number;
    resourceType?: EResourceType;

    // --- 战斗状态 ---
    isAlive: boolean;
    buffs: IBuffInstance[];
    skillCooldowns: Map<string, number>;  // skillId → 剩余冷却回合
    actionHistory: string[];              // 最近使用的技能 ID 记录

    // --- 装备（仅玩家） ---
    equipment?: Map<EEquipSlot, IEquipInstance | null>;
}

/** Buff 实例 */
export interface IBuffInstance {
    /** Buff 配置 ID */
    buffId: string;
    /** 来源实体 UID */
    sourceUid: string;
    /** 运行时唯一 ID（同 ID Buff 独立共存时区分） */
    instanceId: string;
    /** 剩余持续回合 */
    remainingTurns: number;
    /** 当前层数 */
    stacks: number;
    /** Buff 类型 */
    type: EBuffType;
    /** 叠加策略 */
    stackPolicy: EBuffStackPolicy;
    /** 效果值（伤害/治疗/百分比等，按类型解读） */
    value: number;
    /** 修改的属性名（stat_modifier 类型使用） */
    affectedStat?: string;
}

/** 技能实例（运行时引用） */
export interface ISkillInstance {
    skillId: string;
    level: number;
    currentCooldown: number;
}

/** 敌人意图 */
export interface IEnemyIntent {
    type: EIntentType;
    /** 预估伤害/治疗/护盾值（用于 UI 展示） */
    estimatedValue: number;
    /** 关联的技能 ID（如果是技能意图） */
    skillId?: string;
    /** 目标 UID（如有明确目标） */
    targetUid?: string;
}

// ========== 装备 ==========

/** 装备实例 */
export interface IEquipInstance {
    /** 运行时唯一 ID */
    uid: string;
    /** 配置 ID */
    configId: string;
    name: string;
    slot: EEquipSlot;
    quality: EItemQuality;
    /** 基础属性加成 */
    baseStats: IStatModifier[];
    /** 前缀词缀 */
    prefix?: IAffix;
    /** 后缀词缀 */
    suffix?: IAffix;
}

/** 属性修改器 */
export interface IStatModifier {
    stat: string;      // 如 'atk', 'def', 'hp', 'spd', 'critRate'
    flat: number;      // 固定加成
    percent: number;   // 百分比加成（0.1 = 10%）
}

/** 词缀 */
export interface IAffix {
    id: string;
    name: string;
    modifiers: IStatModifier[];
}

// ========== 物品 ==========

/** 背包物品实例 */
export interface IItemInstance {
    uid: string;
    configId: string;
    name: string;
    type: EItemType;
    quality: EItemQuality;
    count: number;
}

// ========== 地图 ==========

/** 地图节点 */
export interface IMapNode {
    /** 节点 ID（格式：floor_row_col） */
    id: string;
    /** 所在行 */
    row: number;
    /** 所在列 */
    col: number;
    /** 房间类型 */
    roomType: ERoomType;
    /** 连接的下一行节点 ID 列表 */
    connections: string[];
    /** 是否已访问 */
    visited: boolean;
    /** 房间内容（进入时生成） */
    content?: IRoomContent;
}

/** 楼层地图 */
export interface IFloorMap {
    /** 楼层编号（0-based） */
    floorIndex: number;
    /** 楼层主题名 */
    themeName: string;
    /** 所有节点 */
    nodes: Map<string, IMapNode>;
    /** 总行数 */
    totalRows: number;
    /** 当前玩家所在节点 ID */
    currentNodeId: string | null;
}

/** 房间内容 */
export interface IRoomContent {
    /** 战斗房间：敌人编队 */
    enemies?: ICombatFormation;
    /** 事件房间：事件 ID */
    eventId?: string;
    /** 商店房间：商品列表 */
    shopItems?: IShopItem[];
    /** 休息房间：可用选项 */
    restOptions?: IRestOption[];
    /** 宝藏房间：奖励选择 */
    treasureChoices?: IItemInstance[];
}

/** 战斗编队 */
export interface ICombatFormation {
    enemies: { configId: string; level: number }[];
}

/** 商店商品 */
export interface IShopItem {
    item: IItemInstance;
    price: number;
    sold: boolean;
}

/** 休息选项 */
export interface IRestOption {
    type: 'heal' | 'upgrade' | 'remove';
    description: string;
}

// ========== 轮回 ==========

/** 单次轮回上下文 */
export interface IRunContext {
    /** 轮回种子 */
    seed: string;
    /** 当前楼层索引 */
    currentFloor: number;
    /** 总楼层数 */
    totalFloors: number;
    /** 当前楼层地图 */
    floorMap: IFloorMap | null;
    /** 玩家角色数据 */
    player: ICombatEntity;
    /** 背包 */
    inventory: IItemInstance[];
    /** 金币 */
    gold: number;
    /** 已选职业 */
    profession: EProfession;
    /** 难度 */
    difficulty: string;
    /** 轮回统计 */
    stats: IRunStats;
}

/** 轮回统计 */
export interface IRunStats {
    /** 击杀普通敌人数 */
    normalKills: number;
    /** 击杀精英数 */
    eliteKills: number;
    /** 击杀 Boss 数 */
    bossKills: number;
    /** 探索房间数 */
    roomsExplored: number;
    /** 获得金币总量 */
    goldEarned: number;
    /** 花费金币总量 */
    goldSpent: number;
    /** 受到总伤害 */
    damageTaken: number;
    /** 造成总伤害 */
    damageDealt: number;
    /** 最大单次伤害 */
    maxSingleDamage: number;
    /** 回合数 */
    totalTurns: number;
    /** 达到的最高楼层 */
    highestFloor: number;
    /** 是否通关 */
    victory: boolean;
}

/** 轮回结算结果 */
export interface ISettlementResult {
    /** 获得的宿业值 */
    karmaEarned: number;
    /** 结算明细 */
    breakdown: {
        base: number;
        killBonus: number;
        exploreBonus: number;
        difficultyMultiplier: number;
    };
    /** 解锁的新内容 */
    unlocks: string[];
    /** 统计数据 */
    stats: IRunStats;
}

// ========== Meta 系统 ==========

/** 跨轮回持久数据 */
export interface IMetaData {
    /** 宿业值 */
    karma: number;
    /** 总轮回次数 */
    runCount: number;
    /** 通关次数 */
    clearCount: number;
    /** 已解锁天赋 ID 列表 */
    unlockedTalents: string[];
    /** NPC 好感度 */
    npcFavor: Record<string, number>;
    /** 图鉴 */
    codex: ICodexData;
    /** 最佳轮回记录 */
    bestRun: IBestRunRecord | null;
    /** 已解锁的职业 */
    unlockedProfessions: EProfession[];
}

/** 图鉴数据 */
export interface ICodexData {
    /** 遇到的敌人 */
    enemies: Record<string, ICodexEntry>;
    /** 获得过的物品 */
    items: Record<string, ICodexEntry>;
    /** 使用过的技能 */
    skills: Record<string, ICodexEntry>;
    /** 触发过的事件 */
    events: Record<string, ICodexEntry>;
}

/** 图鉴条目 */
export interface ICodexEntry {
    /** 首次遇到的轮回次数 */
    firstEncounterRun: number;
    /** 遭遇/获取次数 */
    encounterCount: number;
    /** 击杀/使用次数 */
    actionCount: number;
}

/** 最佳轮回记录 */
export interface IBestRunRecord {
    profession: EProfession;
    highestFloor: number;
    totalKills: number;
    victory: boolean;
    seed: string;
}

// ========== 动作 ==========

/** 战斗行动 */
export interface ICombatAction {
    type: EActionType;
    actorUid: string;
    targetUid?: string;
    skillId?: string;
    itemUid?: string;
}

/** 伤害结果 */
export interface IDamageResult {
    rawDamage: number;
    finalDamage: number;
    isCrit: boolean;
    isDodged: boolean;
    elementMultiplier: number;
    shieldAbsorbed: number;
    overkill: number;
}

/** 技能释放结果 */
export interface ISkillResult {
    skillId: string;
    casterUid: string;
    targets: ISkillTargetResult[];
    comboTriggered: string | null;
}

/** 技能对单个目标的结果 */
export interface ISkillTargetResult {
    targetUid: string;
    damage?: IDamageResult;
    healing?: number;
    shieldApplied?: number;
    buffsApplied?: string[];
    buffsRemoved?: string[];
}
