import { Injectable } from '@angular/core';

export interface StoredTrack {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly duration: number;
  readonly addedAt: number;
  /** Present for imported files. */
  readonly blob?: Blob;
  /** Present for direct URL tracks. */
  readonly url?: string;
}

const DB_NAME = 'audio-object';
const STORE = 'tracks';

/** Keeps imported audio in IndexedDB so it survives a reload. Nothing leaves the browser. */
@Injectable({ providedIn: 'root' })
export class TrackStore {
  private database: Promise<IDBDatabase> | undefined;

  async all(): Promise<StoredTrack[]> {
    if (typeof indexedDB === 'undefined') return [];
    const rows = await this.run('readonly', (s) => s.getAll() as IDBRequest<StoredTrack[]>);
    return rows.sort((a, b) => a.addedAt - b.addedAt);
  }

  async put(track: StoredTrack): Promise<void> {
    if (typeof indexedDB === 'undefined') throw new Error('IndexedDB is unavailable');
    await this.run('readwrite', (s) => s.put(track));
  }

  async delete(id: string): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    await this.run('readwrite', (s) => s.delete(id));
  }

  private open(): Promise<IDBDatabase> {
    this.database ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        this.database = undefined;
        reject(request.error);
      };
    });
    return this.database;
  }

  private async run<T>(mode: IDBTransactionMode, op: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = op(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = transaction.onerror = () => reject(transaction.error);
    });
  }
}
