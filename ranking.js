export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyADU_oSktR45TpSZX3X8qKYB4CzPlu6LsE',
  authDomain: 'towerpjj.firebaseapp.com',
  projectId: 'towerpjj',
  storageBucket: 'towerpjj.firebasestorage.app',
  messagingSenderId: '531005416510',
  appId: '1:531005416510:web:3c14a69355227e04921d6f'
};

export const RANK_COLLECTIONS = {
  easy: 'rankings_easy',
  normal: 'rankings_normal',
  hard: 'rankings_hard',
  hell: 'rankings_hell'
};

export const FLOORS_BY_DIFFICULTY = {
  easy: 7,
  normal: 13,
  hard: 20,
  hell: 20
};

export const DIFFICULTY_BY_COURSE_ID = {
  'allstar-easy-7': 'easy',
  'allstar-normal-13': 'normal',
  'allstar-hard-20': 'hard',
  'allstar-hell-20': 'hell'
};

export function difficultyForCourse(course) {
  return DIFFICULTY_BY_COURSE_ID[course?.id] || null;
}

export function sanitizeName(raw) {
  return String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12);
}

export function sanitizeClassName(raw) {
  return String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 10);
}

export function formatRankTime(ms) {
  const totalTenths = Math.max(0, Math.round(Number(ms || 0) / 100));
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

export function encodeRankFields(entry) {
  return {
    name: {stringValue: String(entry.name)},
    className: {stringValue: String(entry.className || '')},
    difficulty: {stringValue: String(entry.difficulty)},
    mode: {stringValue: String(entry.mode)},
    floors: {integerValue: String(Math.round(entry.floors))},
    cleared: {booleanValue: Boolean(entry.cleared)},
    timeMs: {integerValue: String(Math.round(entry.timeMs))},
    wrong: {integerValue: String(Math.round(entry.wrong))},
    falls: {integerValue: String(Math.round(entry.falls))},
    character: {integerValue: String(Math.round(entry.character))},
    createdAt: {integerValue: String(Math.round(entry.createdAt))}
  };
}

function readInt(field, fallback = 0) {
  if (!field) return fallback;
  const raw = field.integerValue ?? field.doubleValue;
  if (raw === undefined || raw === null) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

export function decodeRankDocument(doc) {
  const f = doc?.fields;
  if (!f) return null;
  const name = sanitizeName(f.name?.stringValue ?? '');
  const timeMs = readInt(f.timeMs, 0);
  if (!name || !Number.isFinite(timeMs) || timeMs <= 0) return null;
  const difficulty = String(f.difficulty?.stringValue ?? '');
  const mode = f.mode?.stringValue === 'challenge' ? 'challenge' : 'normal';
  const docName = typeof doc.name === 'string' ? doc.name : '';
  const id = docName ? docName.split('/').pop() : '';
  const defaultFloors = FLOORS_BY_DIFFICULTY[difficulty] || 1;
  const floors = f.floors ? Math.max(1, readInt(f.floors, defaultFloors)) : defaultFloors;
  const cleared = f.cleared !== undefined ? Boolean(f.cleared.booleanValue) : true;
  return {
    id,
    name,
    className: sanitizeClassName(f.className?.stringValue ?? ''),
    difficulty,
    mode,
    floors,
    cleared,
    timeMs,
    wrong: Math.max(0, readInt(f.wrong, 0)),
    falls: Math.max(0, readInt(f.falls, 0)),
    character: Math.min(2, Math.max(0, readInt(f.character, 0))),
    createdAt: Math.max(0, readInt(f.createdAt, 0))
  };
}

export function sortRankEntries(entries) {
  return [...entries].sort((a, b) =>
    b.floors - a.floors ||
    Number(Boolean(b.cleared)) - Number(Boolean(a.cleared)) ||
    a.timeMs - b.timeMs ||
    a.wrong - b.wrong ||
    a.falls - b.falls ||
    a.createdAt - b.createdAt
  );
}

export function filterRankEntries(entries, {mode = 'all', className = '', difficulty = 'all'} = {}) {
  return entries.filter(entry =>
    (mode === 'all' || entry.mode === mode) &&
    (difficulty === 'all' || entry.difficulty === difficulty) &&
    (!className || entry.className === className)
  );
}

export function collectClassNames(entries) {
  const set = new Set();
  for (const entry of entries) {
    if (entry.className) set.add(entry.className);
  }
  return [...set].sort((a, b) => a.localeCompare(b, 'ko', {numeric: true}));
}

function makeError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

export class RankingClient {
  constructor(config = FIREBASE_CONFIG, fetchImpl = (...args) => globalThis.fetch(...args)) {
    this.config = config;
    this.fetch = fetchImpl;
  }

  collectionUrl(difficulty, query = '') {
    const collection = RANK_COLLECTIONS[difficulty];
    if (!collection) throw makeError('VALIDATION', '지원하지 않는 난이도예요.');
    const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(this.config.projectId)}/databases/(default)/documents/${collection}`;
    const sep = query ? `?${query}&` : '?';
    return `${base}${sep}key=${encodeURIComponent(this.config.apiKey)}`;
  }

  classifyHttpError(status, bodyText = '') {
    if (status === 403 || bodyText.includes('PERMISSION_DENIED')) {
      return makeError('PERMISSION_DENIED', 'Firestore 보안 규칙 설정이 필요해요. Firebase 콘솔에서 규칙을 적용해 주세요.');
    }
    if (status === 404 || bodyText.includes('NOT_FOUND')) {
      return makeError('NOT_FOUND', 'Firestore 데이터베이스가 아직 생성되지 않았어요. Firebase 콘솔에서 Firestore를 만들어 주세요.');
    }
    return makeError(`HTTP_${status}`, '랭킹 서버 응답 오류가 발생했어요. 잠시 후 다시 시도해 주세요.');
  }

  async submit({name, difficulty, mode = 'challenge', floors, cleared = true, elapsed, wrong = 0, falls = 0, character = 0}) {
    if (!RANK_COLLECTIONS[difficulty]) {
      throw makeError('VALIDATION', '이지·노말·하드·헬 기본 코스에서만 랭킹을 등록할 수 있어요.');
    }
    if (mode !== 'challenge') {
      throw makeError('VALIDATION', '랭킹은 도전자 모드에서만 등록할 수 있어요.');
    }
    const cleanName = sanitizeName(name);
    if (!cleanName) {
      throw makeError('VALIDATION', '이름 또는 닉네임을 입력해 주세요.');
    }
    const numElapsed = Number(elapsed);
    if (!Number.isFinite(numElapsed) || numElapsed <= 0) {
      throw makeError('VALIDATION', '올바른 완주 기록이 아니에요.');
    }
    const maxFloors = FLOORS_BY_DIFFICULTY[difficulty];
    const safeCleared = Boolean(cleared);
    const safeFloors = safeCleared
      ? maxFloors
      : Math.max(1, Math.min(maxFloors, Math.round(Number(floors) || 1)));
    const entry = {
      name: cleanName,
      className: '',
      difficulty,
      mode: 'challenge',
      floors: safeFloors,
      cleared: safeCleared,
      timeMs: Math.max(1000, Math.min(3600000, Math.round(numElapsed * 1000))),
      wrong: Math.max(0, Math.min(500, Math.round(Number(wrong) || 0))),
      falls: Math.max(0, Math.min(500, Math.round(Number(falls) || 0))),
      character: Math.max(0, Math.min(2, Math.round(Number(character) || 0))),
      createdAt: Date.now()
    };

    let response;
    try {
      response = await this.fetch(this.collectionUrl(difficulty), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({fields: encodeRankFields(entry)})
      });
    } catch {
      throw makeError('NETWORK', '랭킹 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.');
    }

    if (!response.ok) {
      let bodyText = '';
      try { bodyText = await response.text(); } catch {}
      throw this.classifyHttpError(response.status, bodyText);
    }

    let data = {};
    try { data = await response.json(); } catch {}
    const id = typeof data?.name === 'string' ? data.name.split('/').pop() : `local-${entry.createdAt}`;
    return {id, ...entry};
  }

  async list(difficulty, {pageSize = 200} = {}) {
    if (!RANK_COLLECTIONS[difficulty]) {
      throw makeError('VALIDATION', '지원하지 않는 난이도예요.');
    }
    const safePageSize = Math.max(1, Math.min(500, Math.round(Number(pageSize) || 200)));
    let response;
    try {
      response = await this.fetch(this.collectionUrl(difficulty, `orderBy=timeMs&pageSize=${safePageSize}`));
    } catch {
      throw makeError('NETWORK', '랭킹 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.');
    }

    if (!response.ok) {
      let bodyText = '';
      try { bodyText = await response.text(); } catch {}
      throw this.classifyHttpError(response.status, bodyText);
    }

    const data = await response.json();
    const docs = Array.isArray(data?.documents) ? data.documents : [];
    return sortRankEntries(docs.map(decodeRankDocument).filter(Boolean));
  }

  async listAll({pageSize = 200} = {}) {
    const results = await Promise.allSettled(
      Object.keys(RANK_COLLECTIONS).map(diff => this.list(diff, {pageSize}))
    );
    const groups = results.filter(r => r.status === 'fulfilled').map(r => r.value);
    if (!groups.length) {
      const rejected = results.find(r => r.status === 'rejected');
      if (rejected) throw rejected.reason;
    }
    return sortRankEntries(groups.flat().filter(entry => entry.mode === 'challenge'));
  }
}

export const rankingClient = new RankingClient(FIREBASE_CONFIG);
