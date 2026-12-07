import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DEMO,BUILT_IN_COURSES,DIFFICULTY_META,HARD_QUESTION_BANK,buildHardQuestions,buildHellQuestions,prepareCourseForRun,BGM_TRACKS,bgmForCourse,clone,cleanCourse,validateCourse,encodeCourse,decodeCourse,courseKey,newCourse,MAX_QUESTIONS,formatTime} from '../docs/courses.js';
import {TowerCore} from '../docs/core.js';
import {H,EYE,STEP,R,BODY,makeFloor,solidAt,onBox,topContact,hazardState,movePlatforms,nearFloors} from '../docs/world.js';
import {TowerScene} from '../docs/scenery.js';
import {TowerRenderer,drawingSize,viewFor} from '../docs/renderer.js';
import {preferences,updateTutorial} from '../docs/preferences.js';
test('demo and JSON export/import preserve every answer and Korean text',async()=>{assert.deepEqual(validateCourse(DEMO),[]);const c=cleanCourse(JSON.parse(JSON.stringify(DEMO)));assert.equal(c.questions.length,9);assert.deepEqual(await decodeCourse(await encodeCourse(c)),c);});
test('drafts cannot start/share before their questions are completed',()=>{assert.ok(validateCourse(newCourse()).length>0);assert.throws(()=>cleanCourse(newCourse()));});
test('reject malformed answers, duplicate choices, unsafe images, and excessive floors',()=>{for(const mutate of [c=>c.questions[0].answer=3,c=>c.questions[0].options[1]=c.questions[0].options[0],c=>c.questions[0].image='javascript:alert(1)',c=>c.questions[0].image='data:image/svg+xml;base64,abc',c=>c.questions=Array(MAX_QUESTIONS+1).fill(c.questions[0]),c=>c.checkpointEvery=0]){const c=clone(DEMO);mutate(c);assert.ok(validateCourse(c).length>0);assert.throws(()=>cleanCourse(c));}});
test('share links reject corrupt and oversized payloads',async()=>{await assert.rejects(()=>decodeCourse('wrong.abc'));await assert.rejects(()=>decodeCourse('z.'+'a'.repeat(100001)));await assert.rejects(()=>decodeCourse('j.%%%%'));});
test('records retain legacy keys and isolate the new rules, course contents and modes',()=>{const c=clone(DEMO),k=courseKey(c,'normal',true);assert.notEqual(k,courseKey(c,'challenge',true));assert.notEqual(k,courseKey(c,'normal',false));assert.notEqual(courseKey(c,'normal'),courseKey(c,'normal',false));c.questions[0].options[0]='다른 정답';assert.notEqual(k,courseKey(c,'normal',true));assert.equal(formatTime(125.9),'02:05');});
test('render size, aspect, forward perspective and resolution recovery',()=>{
  for(const [w,h] of [[2000,1200],[1024,640],[1440,900],[800,1280]]){const [a,b]=drawingSize(w,h,1,false,2);assert.ok(a*b<=1280*800);assert.ok(Math.abs(a/b-w/h)<.005);}
  const g=new TowerCore(DEMO);g.start();const m=viewFor(DEMO,g,1280,800,0).matrix,p=g.stage.pads[1];assert.ok(m[3]*p.x+m[7]*p.y+m[11]*p.z+m[15]>0);
  const q=Object.create(TowerRenderer.prototype);q.samples=new Float32Array(150);q.scale=1;q.resize=()=>{};q.resetMeter();let now=0;
  for(let i=0;i<300;i++)q.sample(now+=50,50);const low=q.scale;assert.ok(low<=.65);
  for(let i=0;i<2700;i++)q.sample(now+=16.7,16.7);assert.ok(q.scale>low&&q.scale<=1);
});

test('built-in difficulty courses and 60-question tiered Hard bank validate cleanly without excluded characters', () => {
  assert.equal(BUILT_IN_COURSES.length, 4);
  const expected = [
    [DIFFICULTY_META.easy.id, 7],
    [DIFFICULTY_META.normal.id, 13],
    [DIFFICULTY_META.hard.id, 20],
    [DIFFICULTY_META.hell.id, 20]
  ];
  for (let i = 0; i < expected.length; i++) {
    const [id, floors] = expected[i];
    const course = BUILT_IN_COURSES[i];
    assert.equal(course.id, id);
    assert.equal(course.questions.length, floors);
    assert.deepEqual(validateCourse(course), []);
    const cleaned = cleanCourse(course);
    assert.equal(cleaned.questions.length, floors);
    const core = new TowerCore(cleaned);
    core.start();
    assert.equal(core.stages.length, floors);
    for (const q of cleaned.questions) {
      assert.match(q.image, /^\.\/assets\/(characters|gimmicks)\/[a-zA-Z0-9_-]+\.png$/);
      const imgPath = path.resolve(process.cwd(), 'docs', q.image.slice(2));
      assert.ok(fs.existsSync(imgPath), `Missing image asset: ${imgPath}`);
    }
  }

  assert.equal(HARD_QUESTION_BANK.length, 60);
  assert.equal(new Set(HARD_QUESTION_BANK.map(q => q.id)).size, 60);
  const tiers = new Map([['하', 0], ['중', 0], ['상', 0]]);
  for (const q of [...BUILT_IN_COURSES.flatMap(c => c.questions), ...HARD_QUESTION_BANK]) {
    assert.match(q.prompt, /^그림 속 .*이름은 무엇인가요\?$/);
    const ansBase = q.options[q.answer].split('(')[0].trim();
    assert.equal(q.prompt.includes(ansBase), false, `Prompt leaked answer "${ansBase}" in ${q.id}`);
  }
  for (const q of HARD_QUESTION_BANK) {
    tiers.set(q.tier, (tiers.get(q.tier) || 0) + 1);
    assert.match(q.image, /^\.\/assets\/(characters|gimmicks)\/[a-zA-Z0-9_-]+\.png$/);
    const imgPath = path.resolve(process.cwd(), 'docs', q.image.slice(2));
    assert.ok(fs.existsSync(imgPath), `Missing bank image asset: ${imgPath}`);
  }
  assert.deepEqual([...tiers.entries()], [['하', 20], ['중', 20], ['상', 20]]);

  assert.deepEqual(validateCourse({schema: BUILT_IN_COURSES[2].schema, title: '은행 검증', checkpointEvery: 4, questions: HARD_QUESTION_BANK.slice(0, 54)}), []);
  assert.deepEqual(validateCourse({schema: BUILT_IN_COURSES[2].schema, title: '상위 검증', checkpointEvery: 4, questions: HARD_QUESTION_BANK.slice(6)}), []);

  const bankText = JSON.stringify([BUILT_IN_COURSES, HARD_QUESTION_BANK]);
  assert.equal(/초롱핑|반짝핑|빤짝핑/.test(bankText), false);

  const lcg = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const qA = buildHardQuestions(lcg(1));
  const qB = buildHardQuestions(lcg(999));
  const hA = buildHellQuestions(lcg(7));
  assert.equal(qA.length, 20);
  assert.equal(new Set(qA.map(q => q.id)).size, 20);
  assert.equal(new Set(qA.map(q => q.image)).size, 20);
  assert.equal(hA.length, 20);
  assert.equal(new Set(hA.map(q => q.id)).size, 20);
  assert.equal(new Set(hA.map(q => q.image)).size, 20);
  assert.ok(qA.slice(0, 4).every(q => q.category.startsWith('하 ')));
  assert.ok(qA.slice(4, 11).every(q => q.category.startsWith('중 ')));
  assert.ok(qA.slice(11, 20).every(q => q.category.startsWith('상 ')));
  assert.notDeepEqual(qA.map(q => q.id), qB.map(q => q.id));

  const runA = prepareCourseForRun(BUILT_IN_COURSES[2], lcg(7));
  const runB = prepareCourseForRun(BUILT_IN_COURSES[2], lcg(77));
  assert.equal(courseKey(runA, 'challenge'), courseKey(runB, 'challenge'));

  const hardCore = new TowerCore(runA, {mode: 'challenge'});
  const base20 = new TowerCore({...DEMO, id: 'custom-20', questions: Array(20).fill(DEMO.questions[0])}, {mode: 'challenge'});
  assert.ok(hardCore.stages[14].band >= base20.stages[14].band);
  assert.ok(hardCore.stages[18].pads[1].hx < base20.stages[18].pads[1].hx);

  const badPath = clone(BUILT_IN_COURSES[0]);
  badPath.questions[0].image = './assets/characters/../secret.png';
  assert.ok(validateCourse(badPath).length > 0);
});

test('BGM routing assigns dedicated tracks to Easy, Normal/Demo, and Hard, with valid audio assets', () => {
  assert.equal(bgmForCourse(BUILT_IN_COURSES[0]), BGM_TRACKS.easy);
  assert.equal(bgmForCourse(BUILT_IN_COURSES[1]), BGM_TRACKS.normal);
  assert.equal(bgmForCourse(BUILT_IN_COURSES[2]), BGM_TRACKS.hard);
  assert.equal(bgmForCourse(DEMO), BGM_TRACKS.normal);
  for (const rel of Object.values(BGM_TRACKS)) {
    const filePath = path.resolve(process.cwd(), 'docs', rel.slice(2));
    assert.ok(fs.existsSync(filePath), `Missing audio asset: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 100000, `Audio asset too small: ${filePath}`);
  }
  assert.equal(preferences().sound, true);
  assert.equal(preferences({sound: false}).sound, false);
  const previewSrc = fs.readFileSync(path.resolve(process.cwd(), 'tools/preview.mjs'), 'utf8');
  assert.match(previewSrc, /'\.mp3'\s*,\s*'audio\/mpeg'/);
});
