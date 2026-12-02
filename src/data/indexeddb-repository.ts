import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { AppData } from '../domain/types';
import { BaseRepository } from './base-repository';

interface ReadingDB extends DBSchema {
  state: {
    key: string;
    value: AppData;
  };
}

const DB_NAME = 'reading-workbench';
const STORE = 'state';
const KEY = 'app-data';

export class IndexedDbRepository extends BaseRepository {
  private dbPromise: Promise<IDBPDatabase<ReadingDB>> | null = null;

  private getDb(): Promise<IDBPDatabase<ReadingDB>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<ReadingDB>(DB_NAME, 1, {
        upgrade(db) {
          if (!db.objectStoreNames.contains(STORE)) {
            db.createObjectStore(STORE);
          }
        },
      });
    }
    return this.dbPromise;
  }

  protected async load(): Promise<AppData | null> {
    const db = await this.getDb();
    return (await db.get(STORE, KEY)) ?? null;
  }

  protected async save(data: AppData): Promise<void> {
    const db = await this.getDb();
    await db.put(STORE, data, KEY);
  }
}
