/**
 * C-001: 战斗状态机
 * 9 个状态：COMBAT_INIT → TURN_START → BUFF_TICK → ACTION_SORT → WAIT_INPUT → EXEC_ACTION → CHECK_DEATH → TURN_END → COMBAT_END
 */
import { StateMachine, IState } from '../../framework/StateMachine';
import { ECombatState } from '../../data/enums/GameEnums';
import { EventBus } from '../../framework/EventBus';
import { GameEvents } from '../../framework/GameEvents';
import { Logger } from '../../framework/Logger';

type CombatStateHandler = {
    onEnter?: (prevState: ECombatState | null) => void;
    onUpdate?: (dt: number) => void;
    onExit?: (nextState: ECombatState) => void;
};

export class CombatStateMachine {
    private _sm: StateMachine<ECombatState>;
    private _log = Logger.create('CombatSM');

    constructor() {
        this._sm = new StateMachine<ECombatState>('CombatSM');
    }

    /** 注册状态处理器 */
    registerHandler(stateName: ECombatState, handler: CombatStateHandler): this {
        const state: IState<ECombatState> = {
            name: stateName,
            onEnter: (prev) => handler.onEnter?.(prev),
            onUpdate: (dt) => handler.onUpdate?.(dt),
            onExit: (next) => handler.onExit?.(next),
        };
        this._sm.register(state);
        return this;
    }

    /** 注册全部默认状态（仅结构，具体逻辑由 CombatManager 注入） */
    registerAllDefaults(): void {
        const allStates: ECombatState[] = [
            ECombatState.COMBAT_INIT,
            ECombatState.TURN_START,
            ECombatState.BUFF_TICK,
            ECombatState.ACTION_SORT,
            ECombatState.WAIT_INPUT,
            ECombatState.EXEC_ACTION,
            ECombatState.CHECK_DEATH,
            ECombatState.TURN_END,
            ECombatState.COMBAT_END,
        ];

        for (const s of allStates) {
            if (!this._sm.getCurrentState()) {
                this._sm.register({
                    name: s,
                    onEnter: () => this._log.debug(`Enter: ${s}`),
                    onUpdate: () => {},
                    onExit: () => this._log.debug(`Exit: ${s}`),
                });
            }
        }
    }

    transition(state: ECombatState, ...args: any[]): boolean {
        return this._sm.transition(state, ...args);
    }

    update(dt: number): void {
        this._sm.update(dt);
    }

    getCurrentState(): ECombatState | null {
        return this._sm.getCurrentState();
    }

    isInState(state: ECombatState): boolean {
        return this._sm.isInState(state);
    }

    get innerStateMachine(): StateMachine<ECombatState> {
        return this._sm;
    }
}
