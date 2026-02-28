/**
 * D-003: 配置表类型接口
 * 对应 resources/configs/ 下 JSON 数据结构
 */
import {
    EElement, ERoomType, ESkillType, ETargetType, EBuffType,
    EBuffStackPolicy, EEquipSlot, EItemQuality, EItemType,
    EProfession, EResourceType, EEnemyTier, EIntentType,
} from '../enums/GameEnums';

// ========== 敌人配置 ==========

/** 敌人配置表 */
export interface ICfgEnemy {
    id: string;
    name: string;
    tier: EEnemyTier;
    element: EElement;
    /** 基础属性（1级） */
    baseHp: number;
    baseAtk: number;
    baseDef: number;
    baseSpd: number;
    /** 每级成长 */
    hpGrowth: number;
    atkGrowth: number;
    defGrowth: number;
    /** 暴击率 */
    critRate: number;
    /** 暴击倍率 */
    critDmg: number;
    /** 闪避率 */
    dodgeRate: number;
    /** 可用技能 ID 列表 */
    skills: string[];
    /** AI 行为模式 */
    aiPattern: IAIPattern;
    /** 击杀经验 */
    expReward: number;
    /** 击杀金币 */
    goldReward: number;
    /** 掉落表 ID */
    lootTableId?: string;
    /** Spine 资源路径 */
    spineAsset?: string;
    /** 描述 */
    description?: string;
}

/** AI 行为模式 */
export interface IAIPattern {
    /** 行为类型 */
    type: 'sequence' | 'weighted_random' | 'conditional';
    /** 固定序列（sequence 模式） */
    sequence?: IIntentDef[];
    /** 权重随机（weighted_random 模式） */
    weights?: { intent: IIntentDef; weight: number }[];
    /** 条件列表（conditional 模式） */
    conditions?: { condition: IEffectCondition; intent: IIntentDef }[];
    /** 默认意图 */
    fallback?: IIntentDef;
}

/** 意图定义 */
export interface IIntentDef {
    type: EIntentType;
    skillId?: string;
    /** 伤害预估为 ATK 的倍率（用于 UI 展示） */
    damageMultiplier?: number;
}

// ========== 技能配置 ==========

/** 技能配置表 */
export interface ICfgSkill {
    id: string;
    name: string;
    description: string;
    type: ESkillType;
    element: EElement;
    targetType: ETargetType;
    /** 资源消耗 */
    resourceCost: number;
    /** 冷却回合 */
    cooldown: number;
    /** 等级数据 */
    levels: ISkillLevelData[];
    /** 图标路径 */
    icon?: string;
}

/** 技能等级数据 */
export interface ISkillLevelData {
    level: number;
    /** 效果链 */
    effects: ISkillEffectDef[];
    /** 升级描述 */
    upgradeDesc?: string;
}

/** 技能效果定义 */
export interface ISkillEffectDef {
    /** 效果类型 ID（对应 SkillEffectRegistry 注册的 key） */
    effectId: string;
    /** 效果参数 */
    params: Record<string, any>;
    /** 触发条件（可选） */
    condition?: IEffectCondition;
}

/** 效果触发条件 */
export interface IEffectCondition {
    type: 'hp_below' | 'hp_above' | 'has_buff' | 'no_buff' | 'element_match' | 'random' | 'always';
    /** 条件参数（如阈值百分比、Buff ID、概率等） */
    value?: any;
}

// ========== Buff 配置 ==========

/** Buff 配置表 */
export interface ICfgBuff {
    id: string;
    name: string;
    description: string;
    type: EBuffType;
    stackPolicy: EBuffStackPolicy;
    /** 最大层数 */
    maxStacks: number;
    /** 默认持续回合 */
    duration: number;
    /** 效果值（伤害/治疗/百分比等） */
    value: number;
    /** 修改的属性名（stat_modifier 类型） */
    affectedStat?: string;
    /** 是否为负面效果 */
    isDebuff: boolean;
    /** 图标路径 */
    icon?: string;
}

// ========== 物品配置 ==========

/** 物品配置表 */
export interface ICfgItem {
    id: string;
    name: string;
    description: string;
    type: EItemType;
    quality: EItemQuality;
    /** 最大堆叠数 */
    maxStack: number;
    /** 使用效果（消耗品） */
    useEffects?: ISkillEffectDef[];
    /** 装备属性（装备类型） */
    equipSlot?: EEquipSlot;
    /** 基础属性加成（装备类型） */
    baseStats?: { stat: string; min: number; max: number }[];
    /** 可能的前缀词缀池 ID */
    prefixPool?: string[];
    /** 可能的后缀词缀池 ID */
    suffixPool?: string[];
    /** 购买价格 */
    buyPrice: number;
    /** 售卖价格 */
    sellPrice: number;
    /** 图标路径 */
    icon?: string;
}

// ========== 事件配置 ==========

/** 随机事件配置表 */
export interface ICfgEvent {
    id: string;
    name: string;
    description: string;
    /** 事件类型 */
    type: 'choice' | 'combat' | 'narrative' | 'reward' | 'penalty';
    /** 触发条件 */
    triggerConditions?: IEffectCondition[];
    /** 选项列表 */
    choices: IEventChoice[];
    /** 出现权重 */
    weight: number;
    /** 可重复触发 */
    repeatable: boolean;
}

/** 事件选项 */
export interface IEventChoice {
    text: string;
    /** 选项条件（不满足时置灰） */
    condition?: IEffectCondition;
    /** 选择结果 */
    outcomes: IEventOutcome[];
}

/** 事件结果 */
export interface IEventOutcome {
    /** 概率（0~1，同一 choice 的 outcomes 概率之和为 1） */
    probability: number;
    description: string;
    /** 效果列表 */
    effects: IEventEffect[];
}

/** 事件效果 */
export interface IEventEffect {
    type: 'heal' | 'damage' | 'gold' | 'item' | 'buff' | 'debuff' | 'stat' | 'karma';
    value: any;
}

// ========== 职业配置 ==========

/** 职业配置表 */
export interface ICfgProfession {
    id: EProfession;
    name: string;
    description: string;
    element: EElement;
    resourceType: EResourceType;
    /** 基础属性 */
    baseHp: number;
    baseAtk: number;
    baseDef: number;
    baseSpd: number;
    baseResource: number;
    /** 每级成长 */
    hpGrowth: number;
    atkGrowth: number;
    defGrowth: number;
    spdGrowth: number;
    /** 暴击率 */
    baseCritRate: number;
    baseCritDmg: number;
    baseDodgeRate: number;
    /** 初始技能 ID */
    initialSkills: string[];
    /** 技能树（后续扩展） */
    skillTree?: any;
    /** 立绘资源路径 */
    portrait?: string;
    /** Spine 资源路径 */
    spineAsset?: string;
}

// ========== 楼层配置 ==========

/** 楼层配置 */
export interface ICfgFloor {
    index: number;
    name: string;
    theme: string;
    /** 节点行数（不含起点和 Boss 行） */
    middleRows: number;
    /** 每行节点数范围 */
    nodesPerRow: { min: number; max: number };
    /** 房间类型配额 */
    roomQuotas: Record<string, { min: number; max: number; weight: number }>;
    /** 敌人配置 ID 池 */
    enemyPool: string[];
    /** 精英配置 ID 池 */
    elitePool: string[];
    /** Boss 配置 ID */
    bossId: string;
    /** 事件 ID 池 */
    eventPool: string[];
    /** 隐藏房间出现概率 */
    hiddenRoomChance: number;
    /** 难度倍率（属性缩放） */
    difficultyScale: number;
}
