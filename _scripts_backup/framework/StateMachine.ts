/**
 * F-005: 通用状态机
 * 支持 register / transition / update / getCurrentState
 */
import { Logger } from './Logger';

export interface IState<T extends string = string> {
    name: T;
    onEnter(prevState: T | null, ...args: any[]): void;
    onUpdate(dt: number): void;
    onExit(nextState: T): void;
}

export class StateMachine<T extends string = string> {
    private _states: Map<T, IState<T>> = new Map();
    private _currentState: IState<T> | null = null;
    private _currentStateName: T | null = null;
    private _log: Logger;

    constructor(name: string = 'StateMachine') {
        this._log = Logger.create(name);
    }

    /** 注册状态 */
    register(state: IState<T>): this {
        this._states.set(state.name, state);
        return this;
    }

    /** 批量注册 */
    registerAll(states: IState<T>[]): this {
        for (const state of states) {
            this.register(state);
        }
        return this;
    }

    /** 切换状态 */
    transition(nextStateName: T, ...args: any[]): boolean {
        const nextState = this._states.get(nextStateName);
        if (!nextState) {
            this._log.warn(`State "${nextStateName}" not registered`);
            return false;
        }

        if (this._currentStateName === nextStateName) {
            this._log.debug(`Already in state "${nextStateName}", skip`);
            return false;
        }

        const prevName = this._currentStateName;

        if (this._currentState) {
            this._currentState.onExit(nextStateName);
        }

        this._currentState = nextState;
        this._currentStateName = nextStateName;
        nextState.onEnter(prevName, ...args);

        this._log.debug(`${prevName ?? 'null'} → ${nextStateName}`);
        return true;
    }

    /** 驱动当前状态更新 */
    update(dt: number): void {
        this._currentState?.onUpdate(dt);
    }

    /** 获取当前状态名 */
    getCurrentState(): T | null {
        return this._currentStateName;
    }

    /** 判断是否处于某状态 */
    isInState(name: T): boolean {
        return this._currentStateName === name;
    }

    /** 强制设置初始状态（不触发 onEnter） */
    forceState(name: T): void {
        const state = this._states.get(name);
        if (state) {
            this._currentState = state;
            this._currentStateName = name;
        }
    }
}
