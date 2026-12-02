import type { AppData } from '../domain/types';
import { BaseRepository } from './base-repository';
import { deepClone } from './clone';

export class InMemoryRepository extends BaseRepository {
  constructor(private readonly initial?: AppData) {
    super();
  }

  protected async load(): Promise<AppData | null> {
    return this.initial ? deepClone(this.initial) : null;
  }

  protected async save(): Promise<void> {
    // 测试用仓储，不落盘。
  }
}
