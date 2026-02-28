/**
 * R-001: 轮回状态机
 * 5 状态：IDLE → PREPARING → EXPLORING → IN_ROOM → SETTLING
 */
import { StateMachine, IState } from '../../framework/StateMachine';
import { EventBus } from '../../framework/EventBus';
import { GameEvents } from '../../framework/GameEvents';
import { Logger } from '../../framework/Logger';
import { ERunState } from '../../data/enums/GameEnums';

const log = Logger.create('RunSM');

/** 轮回状态机回调接口 */
export interface IRunStateCallbacks {
    onIdle(): void;
    onPreparing(seed: string, professionId: string): void;
    onExploring(): void;
    onEnterRoom(nodeId: string): void;
    onSettling(victory: boolean): void;
}

// ========== 各状态实现 ==========

class IdleState implements IState<ERunState> {
    name = ERunState.IDLE;
    private _callbacks: IRunStateCallbacks;

    constructor(callbacks: IRunStateCallbacks) {
        this._callbacks = callbacks;
    }

    onEnter(_prev: ERunState | null): void {
        log.info('Enter IDLE state');
        this._callbacks.onIdle();
    }

    onUpdate(_dt: number): void { }

    onExit(_next: ERunState): void {
        log.debug('Exit IDLE state');
    }
}

class PreparingState implements IState<ERunState> {
    name = ERunState.PREPARING;
    private _callbacks: IRunStateCallbacks;

    constructor(callbacks: IRunStateCallbacks) {
        this._callbacks = callbacks;
    }

    onEnter(_prev: ERunState | null, seed?: string, professionId?: string): void {
        log.info(`Enter PREPARING state: seed=${seed}, profession=${professionId}`);
        this._callbacks.onPreparing(seed ?? '', professionId ?? '');
    }

    onUpdate(_dt: number): void { }

    onExit(_next: ERunState): void {
        log.debug('Exit PREPARING state');
    }
}

class ExploringState implements IState<ERunState> {
    name = ERunState.EXPLORING;
    private _callbacks: IRunStateCallbacks;

    constructor(callbacks: IRunStateCallbacks) {
        this._callbacks = callbacks;
    }

    onEnter(_prev: ERunState | null): void {
        log.info('Enter EXPLORING state');
        this._callbacks.onExploring();
    }

    onUpdate(_dt: number): void { }

    onExit(_next: ERunState): void {
        log.debug('Exit EXPLORING state');
    }
}

class InRoomState implements IState<ERunState> {
    name = ERunState.IN_ROOM;
    private _callbacks: IRunStateCallbacks;

    constructor(callbacks: IRunStateCallbacks) {
        this._callbacks = callbacks;
    }

    onEnter(_prev: ERunState | null, nodeId?: string): void {
        log.info(`Enter IN_ROOM state: node=${nodeId}`);
        this._callbacks.onEnterRoom(nodeId ?? '');
    }

    onUpdate(_dt: number): void { }

    onExit(_next: ERunState): void {
        log.debug('Exit IN_ROOM state');
    }
}

class SettlingState implements IState<ERunState> {
    name = ERunState.SETTLING;
    private _callbacks: IRunStateCallbacks;

    constructor(callbacks: IRunStateCallbacks) {
        this._callbacks = callbacks;
    }

    onEnter(_prev: ERunState | null, victory?: boolean): void {
        log.info(`Enter SETTLING state: victory=${victory}`);
        this._callbacks.onSettling(victory ?? false);
    }

    onUpdate(_dt: number): void { }

    onExit(_next: ERunState): void {
        log.debug('Exit SETTLING state');
    }
}

// ========== 轮回状态机封装 ==========

export class RunStateMachine {
    private _sm: StateMachine<ERunState>;

    constructor(callbacks: IRunStateCallbacks) {
        this._sm = new StateMachine<ERunState>('RunSM');

        this._sm.registerAll([
            new IdleState(callbacks),
            new PreparingState(callbacks),
            new ExploringState(callbacks),
            new InRoomState(callbacks),
            new SettlingState(callbacks),
        ]);

        // 初始状态
        this._sm.transition(ERunState.IDLE);
    }

    /** 获取当前状态 */
    get currentState(): ERunState | null {
        return this._sm.getCurrentState();
    }

    /** 是否处于指定状态 */
    isInState(state: ERunState): boolean {
        return this._sm.isInState(state);
    }

    /** 开始准备轮回 */
    startPreparing(seed: string, professionId: string): boolean {
        if (!this._sm.isInState(ERunState.IDLE)) {
            log.warn('Cannot start preparing: not in IDLE state');
            return false;
        }
        return this._sm.transition(ERunState.PREPARING, seed, professionId);
    }

    /** 进入探索状态 */
    startExploring(): boolean {
        if (!this._sm.isInState(ERunState.PREPARING)) {
            log.warn('Cannot start exploring: not in PREPARING state');
            return false;
        }
        return this._sm.transition(ERunState.EXPLORING);
    }

    /** 进入房间 */
    enterRoom(nodeId: string): boolean {
        if (!this._sm.isInState(ERunState.EXPLORING)) {
            log.warn('Cannot enter room: not in EXPLORING state');
            return false;
        }
        return this._sm.transition(ERunState.IN_ROOM, nodeId);
    }

    /** 离开房间，回到探索 */
    exitRoom(): boolean {
        if (!this._sm.isInState(ERunState.IN_ROOM)) {
            log.warn('Cannot exit room: not in IN_ROOM state');
            return false;
        }
        return this._sm.transition(ERunState.EXPLORING);
    }

    /** 进入结算 */
    startSettling(victory: boolean): boolean {
        const current = this._sm.getCurrentState();
        if (current !== ERunState.EXPLORING && current !== ERunState.IN_ROOM) {
            log.warn('Cannot start settling: not in EXPLORING or IN_ROOM state');
            return false;
        }
        return this._sm.transition(ERunState.SETTLING, victory);
    }

    /** 回到空闲 */
    backToIdle(): boolean {
        if (!this._sm.isInState(ERunState.SETTLING)) {
            log.warn('Cannot back to idle: not in SETTLING state');
            return false;
        }
        return this._sm.transition(ERunState.IDLE);
    }

    /** 驱动更新 */
    update(dt: number): void {
        this._sm.update(dt);
    }
}
