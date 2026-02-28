/**
 * M-002/003/004: DAG 地图生成算法
 * generateFloor(floorIndex, rng) → IFloorMap
 * 步骤：生成节点 → 建立 DAG 连接 → 验证连通性 → 保证至少 2 条路径到 Boss
 * → 分配房间类型 → 精英/商店不在前 2 行 → Boss 前 2 行内至少 1 个休息
 * → 15% 概率隐藏房间
 */
import { Logger } from '../../framework/Logger';
import { IFloorMap, IMapNode } from '../../data/interfaces/CoreInterfaces';
import { ERoomType } from '../../data/enums/GameEnums';
import { SeededRandom } from '../config/RandomManager';
import { MapGraphModel } from './MapGraphModel';

const log = Logger.create('MapGen');

/** 地图生成配置 */
export interface IMapGenConfig {
    /** 总行数（含起点行和 Boss 行） */
    totalRows: number;
    /** 中间行每行最少节点数 */
    minNodesPerRow: number;
    /** 中间行每行最多节点数 */
    maxNodesPerRow: number;
    /** 房间类型配额（百分比，0~1） */
    roomQuotas: {
        normalCombat: number;   // 40%
        eliteCombat: number;    // 15%
        event: number;          // 15%
        shop: number;           // 10%
        rest: number;           // 10%
        treasure: number;       // 10%
    };
    /** 隐藏房间概率 */
    hiddenRoomChance: number;
    /** 楼层主题名 */
    themeName: string;
}

/** 默认地图生成配置 */
const DEFAULT_MAP_CONFIG: IMapGenConfig = {
    totalRows: 6,
    minNodesPerRow: 1,
    maxNodesPerRow: 3,
    roomQuotas: {
        normalCombat: 0.40,
        eliteCombat: 0.15,
        event: 0.15,
        shop: 0.10,
        rest: 0.10,
        treasure: 0.10,
    },
    hiddenRoomChance: 0.15,
    themeName: '未知秘境',
};

/** 楼层主题表 */
const FLOOR_THEMES: string[] = [
    '墨池深渊',
    '纸鹤仙境',
    '壁画长廊',
    '影殿迷宫',
    '轮回彼岸',
];

export class MapGenerator {

    /**
     * 生成一层楼的地图
     * @param floorIndex 楼层索引 (0-based)
     * @param rng 确定性随机数生成器
     * @param config 可选的自定义配置
     */
    static generateFloor(
        floorIndex: number,
        rng: SeededRandom,
        config?: Partial<IMapGenConfig>
    ): IFloorMap {
        const cfg: IMapGenConfig = { ...DEFAULT_MAP_CONFIG, ...config };
        cfg.themeName = config?.themeName ?? FLOOR_THEMES[floorIndex % FLOOR_THEMES.length];

        log.info(`Generating floor ${floorIndex}: ${cfg.themeName}`);

        const model = new MapGraphModel(floorIndex, cfg.themeName);
        model.totalRows = cfg.totalRows;

        // === 步骤 1：生成节点 ===
        MapGenerator._generateNodes(model, cfg, rng);

        // === 步骤 2：建立 DAG 连接 ===
        MapGenerator._buildConnections(model, cfg, rng);

        // === 步骤 3：验证连通性 + 保证至少 2 条路径到 Boss ===
        MapGenerator._ensureConnectivity(model, cfg, rng);

        // === 步骤 4：分配房间类型 ===
        MapGenerator._assignRoomTypes(model, cfg, rng);

        // === 步骤 5：隐藏房间 ===
        MapGenerator._addHiddenRooms(model, cfg, rng);

        log.info(`Floor ${floorIndex} generated: ${model.nodeCount} nodes, ${cfg.totalRows} rows`);
        model.debugPrint();

        return model.floorMap;
    }

    // ========== 步骤 1：生成节点 ==========

    private static _generateNodes(
        model: MapGraphModel,
        cfg: IMapGenConfig,
        rng: SeededRandom
    ): void {
        const floorIdx = model.floorIndex;
        const totalRows = cfg.totalRows;

        for (let row = 0; row < totalRows; row++) {
            let colCount: number;

            if (row === 0) {
                // 起点行：固定 1 列
                colCount = 1;
            } else if (row === totalRows - 1) {
                // Boss 行：固定 1 列
                colCount = 1;
            } else {
                // 中间行：随机 1~3 列
                colCount = rng.intBetween(cfg.minNodesPerRow, cfg.maxNodesPerRow);
            }

            for (let col = 0; col < colCount; col++) {
                const nodeId = `${floorIdx}_${row}_${col}`;
                const node: IMapNode = {
                    id: nodeId,
                    row,
                    col,
                    roomType: ERoomType.NORMAL_COMBAT, // 临时占位，后续分配
                    connections: [],
                    visited: false,
                };

                // 起点行和 Boss 行固定类型
                if (row === 0) {
                    node.roomType = ERoomType.START;
                } else if (row === totalRows - 1) {
                    node.roomType = ERoomType.BOSS;
                }

                model.addNode(node);
            }
        }
    }

    // ========== 步骤 2：建立 DAG 连接 ==========

    private static _buildConnections(
        model: MapGraphModel,
        cfg: IMapGenConfig,
        rng: SeededRandom
    ): void {
        const totalRows = cfg.totalRows;

        for (let row = 0; row < totalRows - 1; row++) {
            const currentRow = model.getNodesInRow(row);
            const nextRow = model.getNodesInRow(row + 1);

            if (currentRow.length === 0 || nextRow.length === 0) continue;

            // 确保每个当前行节点至少连接一个下一行节点
            for (const node of currentRow) {
                // 随机选择 1~2 个连接目标
                const connCount = Math.min(
                    nextRow.length,
                    rng.intBetween(1, Math.min(2, nextRow.length))
                );
                const targets = rng.sample(nextRow, connCount);
                for (const target of targets) {
                    model.addConnection(node.id, target.id);
                }
            }

            // 确保下一行每个节点至少被一个前驱连接
            for (const nextNode of nextRow) {
                const preds = model.getPredecessors(nextNode.id);
                if (preds.length === 0) {
                    // 随机选一个当前行节点连过来
                    const source = rng.pick(currentRow);
                    model.addConnection(source.id, nextNode.id);
                }
            }
        }
    }

    // ========== 步骤 3：验证连通性 ==========

    private static _ensureConnectivity(
        model: MapGraphModel,
        cfg: IMapGenConfig,
        rng: SeededRandom
    ): void {
        const startNodes = model.getNodesInRow(0);
        const bossNodes = model.getNodesInRow(cfg.totalRows - 1);

        if (startNodes.length === 0 || bossNodes.length === 0) {
            log.error('No start or boss nodes!');
            return;
        }

        const startId = startNodes[0].id;
        const bossId = bossNodes[0].id;

        // 检查连通性
        if (!model.isReachable(startId, bossId)) {
            log.warn('Boss not reachable from start, adding fallback connections');
            // 逐行检查，确保从起点开始每行都能到达下一行
            for (let row = 0; row < cfg.totalRows - 1; row++) {
                const currentRow = model.getNodesInRow(row);
                const nextRow = model.getNodesInRow(row + 1);
                // 确保至少有一条连接
                let hasConn = false;
                for (const node of currentRow) {
                    if (node.connections.some(c => nextRow.some(n => n.id === c))) {
                        hasConn = true;
                        break;
                    }
                }
                if (!hasConn && currentRow.length > 0 && nextRow.length > 0) {
                    model.addConnection(currentRow[0].id, nextRow[0].id);
                }
            }
        }

        // 保证至少 2 条不同路径到 Boss
        let pathCount = model.countPaths(startId, bossId);
        let attempts = 0;
        const maxAttempts = 10;

        while (pathCount < 2 && attempts < maxAttempts) {
            attempts++;
            // 在中间行之间添加额外连接来增加路径
            const randomRow = rng.intBetween(1, cfg.totalRows - 2);
            const nodesInRow = model.getNodesInRow(randomRow);
            const nodesInNextRow = model.getNodesInRow(randomRow + 1);

            if (nodesInRow.length > 0 && nodesInNextRow.length > 0) {
                const from = rng.pick(nodesInRow);
                const to = rng.pick(nodesInNextRow);
                model.addConnection(from.id, to.id);
            }

            pathCount = model.countPaths(startId, bossId);
        }

        log.info(`Path count from start to boss: ${pathCount}`);
    }

    // ========== 步骤 4：分配房间类型 ==========

    private static _assignRoomTypes(
        model: MapGraphModel,
        cfg: IMapGenConfig,
        rng: SeededRandom
    ): void {
        const totalRows = cfg.totalRows;

        // 收集需要分配类型的中间节点（排除起点行和 Boss 行）
        const middleNodes: IMapNode[] = [];
        for (let row = 1; row < totalRows - 1; row++) {
            middleNodes.push(...model.getNodesInRow(row));
        }

        if (middleNodes.length === 0) return;

        const totalMiddle = middleNodes.length;
        const quotas = cfg.roomQuotas;

        // 计算各类型数量
        const typeCounts: { type: ERoomType; count: number }[] = [
            { type: ERoomType.NORMAL_COMBAT, count: Math.max(1, Math.round(totalMiddle * quotas.normalCombat)) },
            { type: ERoomType.ELITE_COMBAT, count: Math.max(0, Math.round(totalMiddle * quotas.eliteCombat)) },
            { type: ERoomType.EVENT, count: Math.max(0, Math.round(totalMiddle * quotas.event)) },
            { type: ERoomType.SHOP, count: Math.max(0, Math.round(totalMiddle * quotas.shop)) },
            { type: ERoomType.REST, count: Math.max(0, Math.round(totalMiddle * quotas.rest)) },
            { type: ERoomType.TREASURE, count: Math.max(0, Math.round(totalMiddle * quotas.treasure)) },
        ];

        // 调整总数使之等于 middleNodes 数量
        let totalAssigned = typeCounts.reduce((sum, tc) => sum + tc.count, 0);
        while (totalAssigned > totalMiddle) {
            // 减少最多的类型
            typeCounts.sort((a, b) => b.count - a.count);
            if (typeCounts[0].count > 0) {
                typeCounts[0].count--;
                totalAssigned--;
            }
        }
        while (totalAssigned < totalMiddle) {
            // 增加普通战斗
            typeCounts[0].count++;
            totalAssigned++;
        }

        // 构建类型池
        const typePool: ERoomType[] = [];
        for (const tc of typeCounts) {
            for (let i = 0; i < tc.count; i++) {
                typePool.push(tc.type);
            }
        }

        // 洗牌
        const shuffled = rng.shuffle(typePool);

        // 分配前先标记哪些节点有位置约束
        // 精英和商店不在前 2 行（row 1, 2 即 index 1, 2）
        // Boss 前 2 行内至少 1 个休息（row totalRows-2, totalRows-3）
        const RESTRICTED_ROWS = new Set([1, 2]); // 前 2 行（中间行的 row 1,2）
        const BOSS_NEAR_ROWS = new Set([totalRows - 2, totalRows - 3]); // Boss 前 2 行

        // 先尝试直接分配，然后修正约束
        for (let i = 0; i < middleNodes.length; i++) {
            middleNodes[i].roomType = shuffled[i];
        }

        // 约束修正 1：精英和商店不在前 2 行
        for (const node of middleNodes) {
            if (RESTRICTED_ROWS.has(node.row)) {
                if (node.roomType === ERoomType.ELITE_COMBAT || node.roomType === ERoomType.SHOP) {
                    // 找一个不在受限行的非精英/非商店节点交换
                    const swapTarget = middleNodes.find(
                        n => !RESTRICTED_ROWS.has(n.row) &&
                            n.roomType !== ERoomType.ELITE_COMBAT &&
                            n.roomType !== ERoomType.SHOP
                    );
                    if (swapTarget) {
                        const temp = node.roomType;
                        node.roomType = swapTarget.roomType;
                        swapTarget.roomType = temp;
                    } else {
                        // 无法交换，强制为普通战斗
                        node.roomType = ERoomType.NORMAL_COMBAT;
                    }
                }
            }
        }

        // 约束修正 2：Boss 前 2 行内至少 1 个休息
        const bossNearNodes = middleNodes.filter(n => BOSS_NEAR_ROWS.has(n.row));
        const hasRest = bossNearNodes.some(n => n.roomType === ERoomType.REST);

        if (!hasRest && bossNearNodes.length > 0) {
            // 找一个 Boss 前 2 行的非关键节点设为休息
            const candidate = bossNearNodes.find(
                n => n.roomType === ERoomType.NORMAL_COMBAT || n.roomType === ERoomType.EVENT
            ) ?? bossNearNodes[0];

            // 把被替换的类型给一个其他位置的休息站
            const restNode = middleNodes.find(
                n => n.roomType === ERoomType.REST && !BOSS_NEAR_ROWS.has(n.row)
            );

            if (restNode) {
                restNode.roomType = candidate.roomType;
            }
            candidate.roomType = ERoomType.REST;
        }
    }

    // ========== 步骤 5：隐藏房间 ==========

    private static _addHiddenRooms(
        model: MapGraphModel,
        cfg: IMapGenConfig,
        rng: SeededRandom
    ): void {
        if (cfg.hiddenRoomChance <= 0) return;

        // 15% 概率在地图中添加一个隐藏房间
        if (!rng.chance(cfg.hiddenRoomChance)) return;

        // 选择中间的行放置隐藏房间
        const totalRows = cfg.totalRows;
        const targetRow = rng.intBetween(2, totalRows - 2);
        const nodesInRow = model.getNodesInRow(targetRow);

        // 在该行添加一个额外的隐藏节点
        const hiddenCol = nodesInRow.length; // 放在该行最右边
        const hiddenId = `${model.floorIndex}_${targetRow}_h${hiddenCol}`;

        const hiddenNode: IMapNode = {
            id: hiddenId,
            row: targetRow,
            col: hiddenCol,
            roomType: ERoomType.HIDDEN,
            connections: [],
            visited: false,
        };
        model.addNode(hiddenNode);

        // 从前一行随机一个节点连过来
        const prevRow = model.getNodesInRow(targetRow - 1);
        if (prevRow.length > 0) {
            const source = rng.pick(prevRow);
            model.addConnection(source.id, hiddenId);
        }

        // 连到下一行随机一个节点
        const nextRow = model.getNodesInRow(targetRow + 1);
        if (nextRow.length > 0) {
            const target = rng.pick(nextRow);
            model.addConnection(hiddenId, target.id);
        }

        log.info(`Hidden room added at row ${targetRow}: ${hiddenId}`);
    }
}
