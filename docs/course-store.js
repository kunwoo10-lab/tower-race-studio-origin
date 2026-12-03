// Store each course separately. An entry in the fallback journal is an unsynced local edit.
const STORE = 'courses', PREFIX = 'tower-course-cache-v2:';

function transaction(db, mode, operation) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = operation(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(request?.result);
    tx.onabort = tx.onerror = () => reject(tx.error || request?.error || new Error('코스를 저장할 수 없어요.'));
  });
}
export class CourseStore {
  constructor(indexedDB, storage) {
    this.factory = indexedDB;
    this.storage = storage;
    this.connection = null;
    this.pending = Promise.resolve();
  }
  open() {
    if (!this.factory) return Promise.reject(new Error('IndexedDB unavailable'));
    if (this.connection) return this.connection;
    this.connection = new Promise((resolve, reject) => {
      const request = this.factory.open('tower-race-studio', 1);
      let blocked = false;
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, {keyPath: 'id'});
      };
      request.onsuccess = () => {
        const db = request.result;
        if (blocked) { db.close(); return; }
        db.onversionchange = () => { db.close(); this.connection = null; };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => { blocked = true; reject(new Error('다른 탭에서 저장소를 사용하고 있어요.')); };
    }).catch(error => { this.connection = null; throw error; });
    return this.connection;
  }
  async load(legacyCourses = []) {
    const courses = new Map(legacyCourses.map(c => [c.id, c]));
    const stored = new Set(), journal = new Map();
    let db;
    try {
      db = await this.open();
      for (const c of await transaction(db, 'readonly', s => s.getAll())) {
        courses.set(c.id, c); stored.add(c.id);
      }
    } catch { db = null; }
    try {
      for (let i = 0; i < this.storage.length; i++) {
        const key = this.storage.key(i);
        if (!key?.startsWith(PREFIX)) continue;
        try {
          const raw = this.storage.getItem(key), c = JSON.parse(raw);
          if (c?.id && Array.isArray(c.questions)) { journal.set(key, raw); courses.set(c.id, c); }
        } catch {}
      }
    } catch {}
    if (db) {
      for (const c of courses.values()) {
        const key = PREFIX + c.id;
        if (stored.has(c.id) && !journal.has(key)) continue;
        try {
          await transaction(db, 'readwrite', s => s.put(c));
          if (journal.has(key) && this.storage?.getItem(key) === journal.get(key)) this.storage.removeItem(key);
          stored.add(c.id);
        } catch {}
      }
    }
    this.migrated = !!db && legacyCourses.every(c => stored.has(c.id));
    return [...courses.values()];
  }
  save(course) {
    const write = async () => {
      const key = PREFIX + course.id;
      try {
        const db = await this.open();
        let journal;
        try { journal = this.storage?.getItem(key); } catch {}
        await transaction(db, 'readwrite', s => s.put(course));
        try { if (journal && this.storage?.getItem(key) === journal) this.storage.removeItem(key); } catch {}
        return 'indexedDB';
      } catch {
        if (!this.storage) throw new Error('기기 저장 공간을 사용할 수 없어요.');
        this.storage.setItem(key, JSON.stringify(course));
        return 'localStorage';
      }
    };
    const result = this.pending.then(write);
    this.pending = result.catch(() => {});
    return result;
  }
}
