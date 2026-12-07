import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  FIREBASE_CONFIG,
  RANK_COLLECTIONS,
  RankingClient,
  collectClassNames,
  decodeRankDocument,
  difficultyForCourse,
  encodeRankFields,
  filterRankEntries,
  formatRankTime,
  sanitizeClassName,
  sanitizeName,
  sortRankEntries
} from '../docs/ranking.js';

test('course difficulty mapping, input sanitization, and rank time formatting', () => {
  assert.equal(difficultyForCourse({id: 'allstar-easy-7'}), 'easy');
  assert.equal(difficultyForCourse({id: 'allstar-normal-13'}), 'normal');
  assert.equal(difficultyForCourse({id: 'allstar-hard-20'}), 'hard');
  assert.equal(difficultyForCourse({id: 'allstar-hell-20'}), 'hell');
  assert.equal(difficultyForCourse({id: 'custom-1'}), null);

  assert.equal(sanitizeName('  민\u0007수   1234567890123 '), '민수 123456789');
  assert.equal(sanitizeClassName('  5학년   1반 12345 '), '5학년 1반 123');
  assert.equal(formatRankTime(83450), '01:23.5');
  assert.equal(formatRankTime(0), '00:00.0');
});

test('encodeRankFields and decodeRankDocument handle Firestore REST values, defaults, and invalid docs', () => {
  const sample = {
    name: '하츄핑팬',
    className: '',
    difficulty: 'normal',
    mode: 'challenge',
    floors: 13,
    cleared: true,
    timeMs: 45230,
    wrong: 1,
    falls: 2,
    character: 1,
    createdAt: 1796280000000
  };
  const fields = encodeRankFields(sample);
  assert.equal(fields.timeMs.integerValue, '45230');
  assert.equal(fields.floors.integerValue, '13');
  assert.equal(fields.cleared.booleanValue, true);

  const decoded = decodeRankDocument({
    name: 'projects/towerpjj/databases/(default)/documents/rankings_normal/doc123',
    fields
  });
  assert.deepEqual(decoded, {id: 'doc123', ...sample});

  const legacyDecoded = decodeRankDocument({
    name: 'projects/towerpjj/databases/(default)/documents/rankings_easy/old1',
    fields: {
      name: {stringValue: '기존기록'},
      difficulty: {stringValue: 'easy'},
      mode: {stringValue: 'challenge'},
      timeMs: {integerValue: '32100'}
    }
  });
  assert.equal(legacyDecoded.floors, 7);
  assert.equal(legacyDecoded.cleared, true);

  assert.equal(decodeRankDocument({fields: {name: {stringValue: ''}, timeMs: {integerValue: '5000'}}}), null);
  assert.equal(decodeRankDocument({fields: {name: {stringValue: 'A'}, timeMs: {integerValue: '0'}}}), null);
});

test('sortRankEntries orders 1st place onward by floors descending, cleared status, then time ascending', () => {
  const ordered = sortRankEntries([
    {id: 'easy-clear', floors: 7, cleared: true, timeMs: 18000, wrong: 0, falls: 0, createdAt: 1},
    {id: 'hard-mid-slow', floors: 14, cleared: false, timeMs: 85000, wrong: 0, falls: 0, createdAt: 2},
    {id: 'hard-mid-fast', floors: 14, cleared: false, timeMs: 70000, wrong: 0, falls: 0, createdAt: 3},
    {id: 'normal-clear', floors: 13, cleared: true, timeMs: 50000, wrong: 0, falls: 0, createdAt: 4},
    {id: 'normal-mid-13', floors: 13, cleared: false, timeMs: 42000, wrong: 0, falls: 0, createdAt: 5}
  ]);
  assert.deepEqual(
    ordered.map(e => e.id),
    ['hard-mid-fast', 'hard-mid-slow', 'normal-clear', 'normal-mid-13', 'easy-clear']
  );
});

test('filterRankEntries and collectClassNames filter cleanly by mode and class', () => {
  const entries = [
    {id: '1', name: '가', className: '5-2', mode: 'normal', timeMs: 20000, wrong: 0, falls: 0, character: 0, createdAt: 1},
    {id: '2', name: '나', className: '5-1', mode: 'challenge', timeMs: 21000, wrong: 1, falls: 0, character: 1, createdAt: 2},
    {id: '3', name: '다', className: '', mode: 'normal', timeMs: 22000, wrong: 0, falls: 1, character: 2, createdAt: 3}
  ];
  assert.deepEqual(collectClassNames(entries), ['5-1', '5-2']);
  assert.deepEqual(filterRankEntries(entries, {mode: 'challenge'}).map(e => e.id), ['2']);
  assert.deepEqual(filterRankEntries(entries, {mode: 'all', className: '5-2'}).map(e => e.id), ['1']);
});

test('RankingClient submits summit/mid-run challenge records and lists unified global rankings', async () => {
  const calls = [];
  const mockFetch = async (url, init = {}) => {
    calls.push({url, init});
    if (init.method === 'POST') {
      const body = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          name: 'projects/towerpjj/databases/(default)/documents/rankings_hard/abc999',
          fields: body.fields
        })
      };
    }
    if (url.includes('/rankings_easy')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          documents: [{
            name: 'projects/towerpjj/databases/(default)/documents/rankings_easy/e7',
            fields: encodeRankFields({
              name: '이지완주', className: '', difficulty: 'easy', mode: 'challenge',
              floors: 7, cleared: true, timeMs: 22000, wrong: 0, falls: 0, character: 0, createdAt: 100
            })
          }]
        })
      };
    }
    if (url.includes('/rankings_normal')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          documents: [{
            name: 'projects/towerpjj/databases/(default)/documents/rankings_normal/n13',
            fields: encodeRankFields({
              name: '노말완주', className: '', difficulty: 'normal', mode: 'challenge',
              floors: 13, cleared: true, timeMs: 60000, wrong: 0, falls: 0, character: 1, createdAt: 200
            })
          }]
        })
      };
    }
    if (url.includes('/rankings_hell')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          documents: [{
            name: 'projects/towerpjj/databases/(default)/documents/rankings_hell/hell20',
            fields: encodeRankFields({
              name: '헬완주', className: '', difficulty: 'hell', mode: 'challenge',
              floors: 20, cleared: true, timeMs: 95000, wrong: 0, falls: 1, character: 0, createdAt: 400
            })
          }]
        })
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        documents: [{
          name: 'projects/towerpjj/databases/(default)/documents/rankings_hard/h11',
          fields: encodeRankFields({
            name: '하드11층', className: '', difficulty: 'hard', mode: 'challenge',
            floors: 11, cleared: false, timeMs: 55000, wrong: 1, falls: 2, character: 2, createdAt: 300
          })
        }]
      })
    };
  };

  const client = new RankingClient(FIREBASE_CONFIG, mockFetch);
  await assert.rejects(
    () => client.submit({name: '일반유저', difficulty: 'easy', mode: 'normal', floors: 7, cleared: true, elapsed: 30}),
    err => err.code === 'VALIDATION'
  );

  const midRun = await client.submit({
    name: '  짱구  ',
    difficulty: 'hard',
    mode: 'challenge',
    floors: 11,
    cleared: false,
    elapsed: 42.35,
    wrong: 1,
    falls: 2,
    character: 1
  });
  assert.equal(midRun.id, 'abc999');
  assert.equal(midRun.floors, 11);
  assert.equal(midRun.cleared, false);
  assert.equal(midRun.className, '');
  assert.equal(midRun.mode, 'challenge');
  assert.equal(midRun.timeMs, 42350);
  assert.ok(calls[0].url.includes(`/projects/towerpjj/databases/(default)/documents/${RANK_COLLECTIONS.hard}?key=`));

  const merged = await client.listAll();
  assert.deepEqual(merged.map(e => e.id), ['hell20', 'n13', 'h11', 'e7']);
  assert.deepEqual(filterRankEntries(merged, {mode: 'challenge', difficulty: 'hell'}).map(e => e.id), ['hell20']);
});

test('RankingClient handles empty collections, validation, HTTP errors, and network failures', async () => {
  const emptyClient = new RankingClient(FIREBASE_CONFIG, async () => ({
    ok: true, status: 200, json: async () => ({})
  }));
  assert.deepEqual(await emptyClient.list('hard'), []);

  await assert.rejects(
    () => emptyClient.submit({name: '   ', difficulty: 'easy', elapsed: 10}),
    err => err.code === 'VALIDATION'
  );

  const deniedClient = new RankingClient(FIREBASE_CONFIG, async () => ({
    ok: false, status: 403, text: async () => '{"error":{"status":"PERMISSION_DENIED"}}'
  }));
  await assert.rejects(() => deniedClient.list('normal'), err => err.code === 'PERMISSION_DENIED');

  const missingDbClient = new RankingClient(FIREBASE_CONFIG, async () => ({
    ok: false, status: 404, text: async () => '{"error":{"status":"NOT_FOUND"}}'
  }));
  await assert.rejects(() => missingDbClient.list('normal'), err => err.code === 'NOT_FOUND');

  const offlineClient = new RankingClient(FIREBASE_CONFIG, async () => {
    throw new TypeError('Failed to fetch');
  });
  await assert.rejects(() => offlineClient.list('easy'), err => err.code === 'NETWORK');
});

test('firestore.rules defines challenge-only append-only validation for all four difficulty collections', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  for (const col of ['rankings_easy', 'rankings_normal', 'rankings_hard', 'rankings_hell']) {
    assert.ok(rules.includes(col), `${col} rule missing`);
  }
  assert.ok(rules.includes("request.resource.data.mode == 'challenge'"));
  assert.ok(rules.includes("request.resource.data.className == ''"));
  assert.ok(rules.includes("request.resource.data.floors is int"));
  assert.ok(rules.includes("request.resource.data.cleared is bool"));
  assert.ok(rules.includes('allow update, delete: if false;'));
});
