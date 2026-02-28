/**
 * M-001: 地图图数据结构
 * 存储 IFloorMap / IMapNode，支持 BFS 查询、序列化/反序列化
 */
import { Logger } from '../../framework/Logger';
import { IFloorMap, IMapNode } from '../../data/interfaces/CoreInterfaces';
import { ERoomType } from '../../data/enums/GameEnums';

const log = Logger.create('MapGraph');

/** 序列化用的地图节点（Map → 数组/对象） */
export interface ISerializedFloorMap {
    floorIndex: number;
    themeName: string;
    nodes: ISerializedMapNode[];
    totalRows: number;
    currentNodeId: string | null;
}

export interface ISerializedMapNode {
    id: string;
    row: number;
    col: number;
    roomType: string;
    connections: string[];
    visited: boolean;
}

export class MapGraphModel {
    private _floor: IFloorMap;

    constructor(floorIndex: number = 0, themeName: string = '') {
        this._floor = {
            floorIndex,
            themeName,
            nodes: new Map<string, IMapNode>(),
            totalRows: 0,
            currentNodeId: null,
        };
    }

    /** 获取底层 IFloorMap 数据 */
    get floorMap(): IFloorMap {
        return this._floor;
    }

    get floorIndex(): number {
        return this._floor.floorIndex;
    }

    get totalRows(): number {
        return this._floor.totalRows;
    }

    set totalRows(value: number) {
        this._floor.totalRows = value;
    }

    get currentNodeId(): string | null {
        return this._floor.currentNodeId;
    }

    set currentNodeId(id: string | null) {
        this._floor.currentNodeId = id;
    }

    // ========== 节点操作 ==========

    /** 添加节点 */
    addNode(node: IMapNode): void {
        if (this._floor.nodes.has(node.id)) {
            log.warn(`Node already exists: ${node.id}`);
            return;
        }
        this._floor.nodes.set(node.id, node);
    }

    /** 获取指定节点 */
    getNode(nodeId: string): IMapNode | null {
        return this._floor.nodes.get(nodeId) ?? null;
    }

    /** 获取所有节点 */
    getAllNodes(): IMapNode[] {
        return Array.from(this._floor.nodes.values());
    }

    /** 获取指定行的所有节点 */
    getNodesInRow(row: number): IMapNode[] {
        const result: IMapNode[] = [];
        for (const node of this._floor.nodes.values()) {
            if (node.row === row) {
                result.push(node);
            }
        }
        // 按列排序
        result.sort((a, b) => a.col - b.col);
        return result;
    }

    /** 获取节点总数 */
    get nodeCount(): number {
        return this._floor.nodes.size;
    }

    // ========== 连接操作 ==========

    /** 在两个节点之间添加有向连接（fromId → toId） */
    addConnection(fromId: string, toId: string): boolean {
        const fromNode = this._floor.nodes.get(fromId);
        const toNode = this._floor.nodes.get(toId);

        if (!fromNode) {
            log.warn(`Connection failed: source node ${fromId} not found`);
            return false;
        }
        if (!toNode) {
            log.warn(`Connection failed: target node ${toId} not found`);
            return false;
        }

        if (!fromNode.connections.includes(toId)) {
            fromNode.connections.push(toId);
        }
        return true;
    }

    /** 获取节点的所有连接目标 */
    getConnections(nodeId: string): IMapNode[] {
        const node = this._floor.nodes.get(nodeId);
        if (!node) return [];

        const result: IMapNode[] = [];
        for (const connId of node.connections) {
            const target = this._floor.nodes.get(connId);
            if (target) {
                result.push(target);
            }
        }
        return result;
    }

    /** 获取指向某节点的所有前驱节点（反向查找） */
    getPredecessors(nodeId: string): IMapNode[] {
        const result: IMapNode[] = [];
        for (const node of this._floor.nodes.values()) {
            if (node.connections.includes(nodeId)) {
                result.push(node);
            }
        }
        return result;
    }

    // ========== BFS 可达性查询 ==========

    /** 从指定节点出发，获取所有可达节点（BFS） */
    getReachableNodes(startId: string): IMapNode[] {
        const start = this._floor.nodes.get(startId);
        if (!start) return [];

        const visited = new Set<string>();
        const queue: string[] = [startId];
        const result: IMapNode[] = [];

        visited.add(startId);

        while (queue.length > 0) {
            const currentId = queue.shift()!;
            const currentNode = this._floor.nodes.get(currentId);
            if (!currentNode) continue;

            result.push(currentNode);

            for (const nextId of currentNode.connections) {
                if (!visited.has(nextId)) {
                    visited.add(nextId);
                    queue.push(nextId);
                }
            }
        }

        return result;
    }

    /** 检查从 startId 到 endId 是否可达 */
    isReachable(startId: string, endId: string): boolean {
        if (startId === endId) return true;

        const visited = new Set<string>();
        const queue: string[] = [startId];
        visited.add(startId);

        while (queue.length > 0) {
            const currentId = queue.shift()!;
            const currentNode = this._floor.nodes.get(currentId);
            if (!currentNode) continue;

            for (const nextId of currentNode.connections) {
                if (nextId === endId) return true;
                if (!visited.has(nextId)) {
                    visited.add(nextId);
                    queue.push(nextId);
                }
            }
        }

        return false;
    }

    /** 获取从 startId 到 endId 的所有不同路径数量（DFS） */
    countPaths(startId: string, endId: string): number {
        let count = 0;
        const visited = new Set<string>();

        const dfs = (nodeId: string): void => {
            if (nodeId === endId) {
                count++;
                return;
            }

            visited.add(nodeId);
            const node = this._floor.nodes.get(nodeId);
            if (!node) {
                visited.delete(nodeId);
                return;
            }

            for (const nextId of node.connections) {
                if (!visited.has(nextId)) {
                    dfs(nextId);
                }
            }
            visited.delete(nodeId);
        };

        dfs(startId);
        return count;
    }

    /** 获取玩家当前可到达的下一步节点（基于当前位置） */
    getAvailableNextNodes(): IMapNode[] {
        if (!this._floor.currentNodeId) {
            // 未进入地图，返回第一行节点
            return this.getNodesInRow(0);
        }
        return this.getConnections(this._floor.currentNodeId);
    }

    // ========== 标记操作 ==========

    /** 标记节点为已访问 */
    markVisited(nodeId: string): void {
        const node = this._floor.nodes.get(nodeId);
        if (node) {
            node.visited = true;
        }
    }

    // ========== 序列化/反序列化 ==========

    /** 序列化为普通对象（可 JSON.stringify） */
    serialize(): ISerializedFloorMap {
        const nodes: ISerializedMapNode[] = [];
        for (const node of this._floor.nodes.values()) {
            nodes.push({
                id: node.id,
                row: node.row,
                col: node.col,
                roomType: node.roomType,
                connections: [...node.connections],
                visited: node.visited,
            });
        }

        return {
            floorIndex: this._floor.floorIndex,
            themeName: this._floor.themeName,
            nodes,
            totalRows: this._floor.totalRows,
            currentNodeId: this._floor.currentNodeId,
        };
    }

    /** 从序列化数据恢复 */
    static deserialize(data: ISerializedFloorMap): MapGraphModel {
        const model = new MapGraphModel(data.floorIndex, data.themeName);
        model.totalRows = data.totalRows;
        model.currentNodeId = data.currentNodeId;

        for (const sNode of data.nodes) {
            const node: IMapNode = {
                id: sNode.id,
                row: sNode.row,
                col: sNode.col,
                roomType: sNode.roomType as ERoomType,
                connections: [...sNode.connections],
                visited: sNode.visited,
            };
            model.addNode(node);
        }

        return model;
    }

    /** 从 IFloorMap 创建 */
    static fromFloorMap(floorMap: IFloorMap): MapGraphModel {
        const model = new MapGraphModel(floorMap.floorIndex, floorMap.themeName);
        model.totalRows = floorMap.totalRows;
        model.currentNodeId = floorMap.currentNodeId;

        for (const node of floorMap.nodes.values()) {
            model.addNode(node);
        }

        return model;
    }

    /** 调试：打印地图结构 */
    debugPrint(): void {
        log.info(`=== Floor ${this._floor.floorIndex}: ${this._floor.themeName} ===`);
        for (let row = 0; row < this._floor.totalRows; row++) {
            const nodes = this.getNodesInRow(row);
            const desc = nodes.map(n => `[${n.id}:${n.roomType}]`).join(' ');
            log.info(`Row ${row}: ${desc}`);
        }
        log.info(`Total nodes: ${this.nodeCount}`);
    }
}
