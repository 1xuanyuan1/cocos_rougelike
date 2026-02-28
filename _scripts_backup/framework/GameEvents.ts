/**
 * F-003: 事件常量表
 * 格式：模块:动作，覆盖轮回/战斗/角色/背包/UI 五大类事件
 */
export const GameEvents = {

    // ========== 轮回系统 ==========
    RUN_START: 'run:start',               // 轮回开始
    RUN_END: 'run:end',                   // 轮回结束（死亡/通关）
    RUN_SETTLE: 'run:settle',             // 轮回结算完毕

    FLOOR_ENTER: 'floor:enter',           // 进入新楼层
    FLOOR_CLEAR: 'floor:clear',           // 楼层清理完毕

    ROOM_ENTER: 'room:enter',             // 进入房间
    ROOM_COMPLETE: 'room:complete',       // 房间完成（战斗胜利/事件结束等）
    ROOM_EXIT: 'room:exit',              // 离开房间

    // ========== 战斗系统 ==========
    COMBAT_START: 'combat:start',         // 战斗开始
    COMBAT_END: 'combat:end',             // 战斗结束
    COMBAT_WIN: 'combat:win',             // 战斗胜利
    COMBAT_LOSE: 'combat:lose',           // 战斗失败

    TURN_START: 'turn:start',             // 回合开始
    TURN_END: 'turn:end',                 // 回合结束

    ACTION_EXECUTE: 'action:execute',     // 行动执行
    ACTION_COMPLETE: 'action:complete',   // 行动完成

    ENTITY_DAMAGED: 'entity:damaged',     // 实体受到伤害
    ENTITY_HEALED: 'entity:healed',       // 实体被治疗
    ENTITY_DIED: 'entity:died',           // 实体死亡
    ENTITY_SHIELD: 'entity:shield',       // 护盾变化
    ENTITY_DODGE: 'entity:dodge',         // 闪避触发

    PLAYER_INPUT_WAIT: 'player:input_wait',   // 等待玩家输入
    PLAYER_INPUT_DONE: 'player:input_done',   // 玩家输入完毕

    // ========== 技能系统 ==========
    SKILL_CAST: 'skill:cast',             // 技能释放
    SKILL_HIT: 'skill:hit',              // 技能命中
    SKILL_COOLDOWN: 'skill:cooldown',     // 技能进入冷却
    COMBO_TRIGGER: 'combo:trigger',       // 连携触发

    // ========== Buff 系统 ==========
    BUFF_APPLIED: 'buff:applied',         // Buff 施加
    BUFF_REMOVED: 'buff:removed',         // Buff 移除
    BUFF_STACKED: 'buff:stacked',         // Buff 叠层
    BUFF_TICK: 'buff:tick',               // Buff 回合触发

    // ========== 角色系统 ==========
    CHAR_LEVEL_UP: 'char:level_up',       // 角色升级
    CHAR_ATTR_CHANGED: 'char:attr_changed', // 属性变化
    CHAR_EXP_GAIN: 'char:exp_gain',       // 获得经验

    // ========== 背包/装备 ==========
    ITEM_ACQUIRE: 'item:acquire',         // 获得物品
    ITEM_USE: 'item:use',                 // 使用物品
    ITEM_DROP: 'item:drop',              // 丢弃物品

    EQUIP_WEAR: 'equip:wear',             // 穿戴装备
    EQUIP_REMOVE: 'equip:remove',         // 卸下装备

    // ========== 经济系统 ==========
    GOLD_CHANGE: 'gold:change',           // 金币变化
    KARMA_CHANGE: 'karma:change',         // 宿业值变化
    SHOP_BUY: 'shop:buy',                // 商店购买
    SHOP_SELL: 'shop:sell',              // 商店出售

    // ========== 事件系统 ==========
    EVENT_TRIGGER: 'event:trigger',       // 随机事件触发
    EVENT_CHOOSE: 'event:choose',         // 事件选项选择
    EVENT_RESOLVE: 'event:resolve',       // 事件结果结算

    // ========== NPC 系统 ==========
    NPC_INTERACT: 'npc:interact',         // NPC 交互
    NPC_FAVOR_CHANGE: 'npc:favor_change', // NPC 好感度变化
    NPC_DIALOG: 'npc:dialog',             // NPC 对话

    // ========== Meta 系统 ==========
    META_TALENT_UNLOCK: 'meta:talent_unlock', // 天赋解锁
    META_CODEX_UPDATE: 'meta:codex_update',   // 图鉴更新

    // ========== UI 系统 ==========
    UI_OPEN: 'ui:open',                   // 界面打开
    UI_CLOSE: 'ui:close',                // 界面关闭
    UI_REFRESH: 'ui:refresh',             // 界面刷新

    // ========== 场景系统 ==========
    SCENE_CHANGE_START: 'scene:change_start',   // 场景切换开始
    SCENE_CHANGE_END: 'scene:change_end',       // 场景切换完毕

    // ========== 系统 ==========
    GAME_INIT: 'game:init',               // 游戏初始化完毕
    GAME_PAUSE: 'game:pause',             // 游戏暂停
    GAME_RESUME: 'game:resume',           // 游戏恢复
    CONFIG_LOADED: 'config:loaded',       // 配置表加载完毕
    SAVE_COMPLETE: 'save:complete',       // 存档完成
    SAVE_LOADED: 'save:loaded',           // 存档加载完成
} as const;

/** 事件名类型 */
export type GameEventName = typeof GameEvents[keyof typeof GameEvents];
