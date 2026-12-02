import { DEFAULT_STAGNATION_DAYS, SCHEMA_VERSION } from './constants';
import type { AppData, AppSettings } from './types';

export const DEFAULT_SETTINGS: AppSettings = {
  schemaVersion: SCHEMA_VERSION,
  studentName: '小满',
  grade: '初一',
  term: '上学期',
  stagnationDays: DEFAULT_STAGNATION_DAYS,
  demoDataLoaded: false,
};

export function createEmptyData(settings: Partial<AppSettings> = {}): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    books: [],
    sessions: [],
    notes: [],
    goals: [],
    settings: { ...DEFAULT_SETTINGS, ...settings, schemaVersion: SCHEMA_VERSION },
  };
}
