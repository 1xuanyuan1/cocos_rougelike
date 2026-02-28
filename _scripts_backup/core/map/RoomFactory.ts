/**
 * M-005: 房间内容工厂
 * 根据房间类型生成战斗编队、事件、商品、休息选项、宝藏奖励
 */
import { Logger } from '../../framework/Logger';
import {
    IMapNode, IRoomContent, ICombatFormation,
    IShopItem, IRestOption, IItemInstance,
} from '../../data/interfaces/CoreInterfaces';
import { ERoomType, EItemType, EItemQuality, EEnemyTier } from '../../data/enums/GameEnums';
import { SeededRandom } from '../config/RandomManager';
import { ConfigManager } from '../config/ConfigManager';
import { ICfgEnemy, ICfgFloor, ICfgItem } from '../../data/interfaces/ConfigInterfaces';

const log = Logger.create('RoomFactory');

/** 简易 UID 生成 */
let _roomItemUid = 0;
function genItemUid(): string {
    return `ri_${++_roomItemUid}_${Date.now().toString(36)}`;
}

export class RoomFactory {

    /**
     * 根据节点类型生成房间内容
     * @param node 地图节点
     * @param floorIndex 楼层索引
     * @param rng 确定性随机数生成器
     */
    static createRoomContent(
        node: IMapNode,
        floorIndex: number,
        rng: SeededRandom
    ): IRoomContent {
        switch (node.roomType) {
            case ERoomType.NORMAL_COMBAT:
                return RoomFactory._createCombatRoom(floorIndex, EEnemyTier.NORMAL, rng);
            case ERoomType.ELITE_COMBAT:
                return RoomFactory._createCombatRoom(floorIndex, EEnemyTier.ELITE, rng);
            case ERoomType.BOSS:
                return RoomFactory._createBossRoom(floorIndex, rng);
            case ERoomType.EVENT:
                return RoomFactory._createEventRoom(floorIndex, rng);
            case ERoomType.SHOP:
                return RoomFactory._createShopRoom(floorIndex, rng);
            case ERoomType.REST:
                return RoomFactory._createRestRoom(floorIndex, rng);
            case ERoomType.TREASURE:
                return RoomFactory._createTreasureRoom(floorIndex, rng);
            case ERoomType.HIDDEN:
                return RoomFactory._createHiddenRoom(floorIndex, rng);
            case ERoomType.START:
                return {}; // 起点没有内容
            default:
                log.warn(`Unknown room type: ${node.roomType}`);
                return {};
        }
    }

    // ========== 战斗房间 ==========

    private static _createCombatRoom(
        floorIndex: number,
        tier: EEnemyTier,
        rng: SeededRandom
    ): IRoomContent {
        const cfgMgr = ConfigManager.getInstance();
        const floorCfg = cfgMgr.getFloor(floorIndex);

        let enemyPool: string[];
        let enemyCount: number;

        if (tier === EEnemyTier.ELITE) {
            enemyPool = floorCfg?.elitePool ?? ['elite_ink_warrior'];
            enemyCount = rng.intBetween(1, 2);
        } else {
            enemyPool = floorCfg?.enemyPool ?? ['ink_slime', 'paper_phantom'];
            enemyCount = rng.intBetween(1, 3);
        }

        const level = floorIndex + 1;
        const enemies: { configId: string; level: number }[] = [];

        for (let i = 0; i < enemyCount; i++) {
            const configId = rng.pick(enemyPool);
            enemies.push({ configId, level });
        }

        const formation: ICombatFormation = { enemies };

        log.debug(`Combat room: ${tier}, ${enemies.length} enemies`);
        return { enemies: formation };
    }

    // ========== Boss 房间 ==========

    private static _createBossRoom(
        floorIndex: number,
        rng: SeededRandom
    ): IRoomContent {
        const cfgMgr = ConfigManager.getInstance();
        const floorCfg = cfgMgr.getFloor(floorIndex);

        const bossId = floorCfg?.bossId ?? 'boss_ink_demon';
        const level = floorIndex + 2; // Boss 略高于楼层等级

        const formation: ICombatFormation = {
            enemies: [{ configId: bossId, level }],
        };

        log.debug(`Boss room: ${bossId} lv${level}`);
        return { enemies: formation };
    }

    // ========== 事件房间 ==========

    private static _createEventRoom(
        floorIndex: number,
        rng: SeededRandom
    ): IRoomContent {
        const cfgMgr = ConfigManager.getInstance();
        const floorCfg = cfgMgr.getFloor(floorIndex);

        const eventPool = floorCfg?.eventPool ?? [
            'event_mysterious_merchant',
            'event_ancient_altar',
            'event_wandering_spirit',
            'event_treasure_guardian',
            'event_ink_pool',
        ];

        const eventId = rng.pick(eventPool);
        log.debug(`Event room: ${eventId}`);
        return { eventId };
    }

    // ========== 商店房间 ==========

    private static _createShopRoom(
        floorIndex: number,
        rng: SeededRandom
    ): IRoomContent {
        const shopItemCount = rng.intBetween(3, 5);
        const shopItems: IShopItem[] = [];

        // 生成商店商品：消耗品 + 装备
        const cfgMgr = ConfigManager.getInstance();
        const allItems = cfgMgr.getConfigArray<ICfgItem>('items_basic');

        if (allItems.length > 0) {
            const selectedItems = rng.sample(allItems, Math.min(shopItemCount, allItems.length));
            for (const itemCfg of selectedItems) {
                const priceMultiplier = 1 + floorIndex * 0.2;
                const price = Math.floor(itemCfg.buyPrice * priceMultiplier);

                shopItems.push({
                    item: {
                        uid: genItemUid(),
                        configId: itemCfg.id,
                        name: itemCfg.name,
                        type: itemCfg.type,
                        quality: itemCfg.quality,
                        count: 1,
                    },
                    price,
                    sold: false,
                });
            }
        } else {
            // 配置表未加载时的兜底商品
            for (let i = 0; i < shopItemCount; i++) {
                const qualities = [EItemQuality.COMMON, EItemQuality.UNCOMMON, EItemQuality.RARE];
                const quality = rng.pick(qualities);
                const basePrice = quality === EItemQuality.RARE ? 150 :
                    quality === EItemQuality.UNCOMMON ? 80 : 40;

                shopItems.push({
                    item: {
                        uid: genItemUid(),
                        configId: `shop_item_${i}`,
                        name: `商店物品${i + 1}`,
                        type: EItemType.CONSUMABLE,
                        quality,
                        count: 1,
                    },
                    price: Math.floor(basePrice * (1 + floorIndex * 0.2)),
                    sold: false,
                });
            }
        }

        log.debug(`Shop room: ${shopItems.length} items`);
        return { shopItems };
    }

    // ========== 休息房间 ==========

    private static _createRestRoom(
        _floorIndex: number,
        _rng: SeededRandom
    ): IRoomContent {
        const restOptions: IRestOption[] = [
            {
                type: 'heal',
                description: '在墨池中休息，恢复 30% 最大生命值',
            },
            {
                type: 'upgrade',
                description: '打磨武器，随机强化一个技能等级',
            },
            {
                type: 'remove',
                description: '净化灵魂，移除一个负面状态/低级物品',
            },
        ];

        log.debug('Rest room created');
        return { restOptions };
    }

    // ========== 宝藏房间 ==========

    private static _createTreasureRoom(
        floorIndex: number,
        rng: SeededRandom
    ): IRoomContent {
        const choices: IItemInstance[] = [];
        const choiceCount = 3; // 三选一

        const cfgMgr = ConfigManager.getInstance();
        const allItems = cfgMgr.getConfigArray<ICfgItem>('items_basic');

        if (allItems.length > 0) {
            // 根据楼层筛选合适品质的物品
            const qualityWeights: Record<string, number> = {
                [EItemQuality.COMMON]: Math.max(0, 40 - floorIndex * 10),
                [EItemQuality.UNCOMMON]: 35,
                [EItemQuality.RARE]: 20 + floorIndex * 5,
                [EItemQuality.EPIC]: 5 + floorIndex * 3,
            };

            const filteredItems = allItems.filter(i =>
                qualityWeights[i.quality] !== undefined && qualityWeights[i.quality] > 0
            );

            const selected = rng.sample(
                filteredItems.length > 0 ? filteredItems : allItems,
                Math.min(choiceCount, allItems.length)
            );

            for (const itemCfg of selected) {
                choices.push({
                    uid: genItemUid(),
                    configId: itemCfg.id,
                    name: itemCfg.name,
                    type: itemCfg.type,
                    quality: itemCfg.quality,
                    count: 1,
                });
            }
        } else {
            // 兜底宝藏
            const treasureQualities = [EItemQuality.UNCOMMON, EItemQuality.RARE, EItemQuality.EPIC];
            for (let i = 0; i < choiceCount; i++) {
                choices.push({
                    uid: genItemUid(),
                    configId: `treasure_${floorIndex}_${i}`,
                    name: `秘境宝物${i + 1}`,
                    type: rng.chance(0.5) ? EItemType.EQUIPMENT : EItemType.RELIC,
                    quality: rng.pick(treasureQualities),
                    count: 1,
                });
            }
        }

        log.debug(`Treasure room: ${choices.length} choices`);
        return { treasureChoices: choices };
    }

    // ========== 隐藏房间 ==========

    private static _createHiddenRoom(
        floorIndex: number,
        rng: SeededRandom
    ): IRoomContent {
        // 隐藏房间是特殊宝藏 + 事件的混合
        // 有概率是高品质宝藏或特殊事件
        if (rng.chance(0.5)) {
            // 特殊宝藏
            return RoomFactory._createTreasureRoom(floorIndex + 1, rng); // 品质提升一档
        } else {
            // 特殊事件
            return {
                eventId: 'event_hidden_' + rng.pick([
                    'ancient_scroll',
                    'forgotten_master',
                    'spirit_fountain',
                ]),
            };
        }
    }

    /** 重置物品 UID 计数器（测试用） */
    static resetUidCounter(): void {
        _roomItemUid = 0;
    }
}
