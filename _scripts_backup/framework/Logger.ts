/**
 * F-004: 日志系统
 * 支持 debug / info / warn / error 四级别，模块前缀过滤和开关控制
 */
export enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
    NONE = 4,
}

export class Logger {
    private static _level: LogLevel = LogLevel.DEBUG;
    private static _enabledModules: Set<string> | null = null; // null 表示全部启用

    private _module: string;

    constructor(module: string) {
        this._module = module;
    }

    /** 创建带模块前缀的 Logger 实例 */
    static create(module: string): Logger {
        return new Logger(module);
    }

    /** 设置全局最低输出级别 */
    static setLevel(level: LogLevel): void {
        Logger._level = level;
    }

    /** 仅启用指定模块的日志输出 */
    static setEnabledModules(modules: string[] | null): void {
        Logger._enabledModules = modules ? new Set(modules) : null;
    }

    /** 生产环境一键关闭所有 debug 输出 */
    static setProduction(): void {
        Logger._level = LogLevel.WARN;
    }

    private _isEnabled(level: LogLevel): boolean {
        if (level < Logger._level) return false;
        if (Logger._enabledModules && !Logger._enabledModules.has(this._module)) return false;
        return true;
    }

    private _format(level: string, msg: string): string {
        const time = new Date().toISOString().slice(11, 23); // HH:mm:ss.SSS
        return `[${time}][${level}][${this._module}] ${msg}`;
    }

    debug(msg: string, ...args: any[]): void {
        if (!this._isEnabled(LogLevel.DEBUG)) return;
        console.log(this._format('DBG', msg), ...args);
    }

    info(msg: string, ...args: any[]): void {
        if (!this._isEnabled(LogLevel.INFO)) return;
        console.info(this._format('INF', msg), ...args);
    }

    warn(msg: string, ...args: any[]): void {
        if (!this._isEnabled(LogLevel.WARN)) return;
        console.warn(this._format('WRN', msg), ...args);
    }

    error(msg: string, ...args: any[]): void {
        if (!this._isEnabled(LogLevel.ERROR)) return;
        console.error(this._format('ERR', msg), ...args);
    }
}
