import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DEMO,BUILT_IN_COURSES,DIFFICULTY_META,BGM_TRACKS,bgmForCourse,clone,cleanCourse,validateCourse,encodeCourse,decodeCourse,courseKey,newCourse,MAX_QUESTIONS,formatTime} from '../docs/courses.js';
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

test('built-in difficulty courses cover 40 unique questions across Easy(7), Normal(13), Hard(20) with local pixel assets', () => {
  assert.equal(BUILT_IN_COURSES.length, 3);
  const expected = [
    [DIFFICULTY_META.easy.id, 7],
    [DIFFICULTY_META.normal.id, 13],
    [DIFFICULTY_META.hard.id, 20]
  ];
  const seenAnswers = new Set();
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
      assert.match(q.image, /^\.\/assets\/characters\/q\d{2}\.png$/);
      const imgPath = path.resolve(process.cwd(), 'docs', q.image.slice(2));
      assert.ok(fs.existsSync(imgPath), `Missing image asset: ${imgPath}`);
      seenAnswers.add(q.options[q.answer]);
    }
  }
  assert.equal(seenAnswers.size, 40);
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
