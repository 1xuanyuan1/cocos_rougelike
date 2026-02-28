/**
 * D-005: 配置表文件名与类型映射
 * 新增配置表只需在此处注册
 */
import {
    ICfgEnemy, ICfgSkill, ICfgBuff, ICfgItem, ICfgEvent,
    ICfgProfession, ICfgFloor,
} from '../../data/interfaces/ConfigInterfaces';

/** 配置表注册表 */
export const ConfigTypeMap = {
    'enemies_floor0': null as unknown as ICfgEnemy[],
    'skills_basic': null as unknown as ICfgSkill[],
    'buffs_basic': null as unknown as ICfgBuff[],
    'professions': null as unknown as ICfgProfession[],
    'floors': null as unknown as ICfgFloor[],
    'items_basic': null as unknown as ICfgItem[],
    'events_basic': null as unknown as ICfgEvent[],
} as const;

export type ConfigName = keyof typeof ConfigTypeMap;
export type ConfigDataType<K extends ConfigName> = typeof ConfigTypeMap[K];
