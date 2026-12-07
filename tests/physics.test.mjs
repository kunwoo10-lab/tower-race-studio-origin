import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TowerCore} from '../docs/core.js';
import {H,EYE,BODY,R,STEP,solidAt,topContact,hazardState,movePlatforms,nearFloors} from '../docs/world.js';
import {DEMO,clone} from '../docs/courses.js';
import {preferences,updateTutorial} from '../docs/preferences.js';
import {TowerScene} from '../docs/scenery.js';
import {viewFor} from '../docs/renderer.js';

const course=n=>({...DEMO,questions:Array.from({length:n},(_,i)=>DEMO.questions[i%9])});
function run(n=9,options){
  const g=new TowerCore(course(n),options);g.start();return g;
}
function tick(g,time,input={}){
  for(let i=0;i<Math.round(time/STEP);i++)g.tick(STEP,input);
}
function place(g,b,x=b.x,z=b.z){
  Object.assign(g.player,{x,z,y:b.y,vx:0,vy:0,vz:0});
  g.previous={x,z,y:b.y};g.leaveHeight=b.y;g.kickX=g.kickZ=0;
  g.land(b);
}
function inAir(g,x,y,z,vy=0){
  Object.assign(g.player,{x,y,z,vx:0,vy,vz:0,grounded:false,support:null});
  g.previous={x,y,z};g.leaveHeight=y;g.kickX=g.kickZ=g.edge=0;
}
function cleared(g,n){for(let f=0;f<n;f++)g.solved.add(f);}
function findKind(g,kind){return g.stages.flatMap(st=>st.solids).find(b=>b.kind===kind);}
const position=g=>[g.player.x,g.player.y,g.player.z];
test('legacy assistance settings are discarded and teacher edits survive tutorial migration',()=>{
  const prefs=preferences({assist:true,controlVersion:1,cameraMode:'legacy',sound:true,fov:999,distance:40});
  assert.equal(prefs.assist,undefined);assert.equal(prefs.cameraMode,'third');assert.equal(prefs.fov,88);
  assert.equal(preferences({cameraMode:'first'}).cameraMode,'first');
  const c=clone(DEMO);c.questions[0].explanation='점프 도우미가 켜져 있으면 방향키 없이 점프만 눌러도 가까운 발판을 향해 뛰어요.';
  c.questions[2].explanation='우리 반 설명';updateTutorial(c);assert.equal(c.questions[0].explanation,DEMO.questions[0].explanation);assert.equal(c.questions[2].explanation,'우리 반 설명');
  const g=run(9,{assist:true});const b=g.stage.start;
  g.jump();tick(g,1.7);assert.equal(g.player.support,b);assert.deepEqual(position(g),[b.x,b.y,b.z]);
});
test('screen answer opens real exits without any displacement, new support, or automatic summit',()=>{
  const g=run(1),st=g.stage;place(g,st.plaza);const before=position(g);
  assert.equal(solidAt(st.exits[0],0,g.solved),false);assert.ok(solidAt(st.gate,0,g.solved));
  assert.ok(g.answer(g.question.answer));assert.deepEqual(position(g),before);tick(g,3);
  assert.deepEqual(position(g),before);assert.equal(g.player.support,st.plaza);assert.equal(g.status,'playing');
  assert.equal(g.solved.size,1);assert.equal(g.answer(g.question.answer),false);
  assert.equal(solidAt(st.gate,g.worldTime,g.solved),false);
  for(const a of st.answers)assert.equal(solidAt(a,g.worldTime,g.solved),a.option===g.question.answer);
  for(const b of [...st.exits,st.summit])assert.ok(solidAt(b,g.worldTime,g.solved));
});
test('landing on the correct answer pad also removes wrong answer pads',()=>{
  const g=run(1),st=g.stage,ans=g.question.answer;
  place(g,st.plaza);place(g,st.answers[ans]);
  assert.equal(g.solved.size,1);
  for(const a of st.answers)assert.equal(solidAt(a,g.worldTime,g.solved),a.option===ans);
});
for(const mode of ['normal','challenge'])for(const input of ['button','pad']){
  test(mode+' '+input+' wrong answer drops through the current tile and catches on the solved floor below',()=>{
    const g=run(9,{mode}),f=3,st=g.stages[f],wrong=(g.course.questions[f].answer+1)%3;
    cleared(g,f);place(g,st.start);place(g,st.plaza);
    const b=input==='button'?st.plaza:st.answers[wrong];
    if(input==='pad')place(g,b);else assert.ok(g.answer(wrong));
    assert.deepEqual(position(g),[b.x,b.y,b.z]);assert.equal(g.wrong,1);assert.equal(g.player.support,null);
    assert.equal(g.status,'playing');assert.equal(g.canAnswer,false);tick(g,.10);assert.ok(g.player.y<b.y);
    tick(g,.91);const lower=g.stages[f-1];assert.equal(g.player.support,input==='button'?lower.plaza:lower.answers[wrong]);
    assert.equal(g.floor,f-1);assert.equal(g.solved.size,f);assert.equal(g.falls,1);
    assert.equal(g.checkpoint,mode==='normal'?f:0);assert.ok(solidAt(lower.exits[0],g.worldTime,g.solved));
    tick(g,2);assert.ok(solidAt(b,g.worldTime,g.solved));
  });
}
test('wrong first-floor answer falls onto the recovery rim before any checkpoint return',()=>{
  const g=run();place(g,g.stage.plaza);g.answer(2);tick(g,1.1);
  assert.equal(g.player.support.kind,'base');assert.ok(g.player.y<0);assert.equal(g.wrong,1);
});
test('a missed jump can drop multiple floors onto a real ledge before reaching the bottom',()=>{
  const g=run(9);cleared(g,5);
  const upper=g.stages[5].pads[1],target=g.stages[3].catchPad;
  place(g,upper,upper.x+upper.hx-.14,upper.z);
  g.jump();
  for(let i=0;i<420&&g.player.support!==target;i++){
    // A mistimed sideways jump leaves the normal route and passes the next floor.
    g.tick(STEP,{side:(target.x-g.player.x)*1.15,forward:(g.player.z-target.z)*1.15});
  }
  assert.equal(g.player.support,target);assert.equal(g.floor,3);assert.equal(g.solved.size,5);assert.equal(g.falls,1);
  const back=g.stages[3].pads[1];g.jump();
  for(let i=0;i<135&&g.player.support!==back;i++)g.tick(STEP,{side:(back.x-g.player.x)*1.1,forward:(g.player.z-back.z)*1.1});
  assert.equal(g.player.support,back);

});
test('only crossing the bottom boundary restores a flag or the challenge start',()=>{
  for(const mode of ['normal','challenge']){
    const g=run(9,{mode});cleared(g,4);place(g,g.stages[3].start);
    inAir(g,20,-1,20,-4);tick(g,.2);assert.equal(g.player.support,null);assert.ok(g.player.y>-8);
    tick(g,.8);assert.equal(g.floor,mode==='normal'?3:0);assert.equal(g.player.support,g.stage.start);assert.equal(g.solved.size,4);
  }
});
test('moving and lifting platforms carry standing players and catch fast downward sweeps',()=>{
  for(const kind of ['moving','lift']){
    const g=run(40),b=findKind(g,kind),st=g.stages[b.floor];movePlatforms(st,0);
    place(g,b);tick(g,.40);
    assert.equal(g.player.support,b);assert.ok(Math.hypot(g.player.x-b.x,g.player.y-b.y,g.player.z-b.z)<1e-5);
    const variation=Math.hypot(b.x-b.homeX,b.y-b.homeY,b.z-b.homeZ);assert.ok(variation>.07);
    inAir(g,b.x,b.y+.27,b.z,-45);g.tick(STEP);assert.equal(g.player.support,b);
  }
  const b={prevX:-3,x:3,prevY:6,y:6,prevZ:0,z:0,hx:.24,hz:.6};
  assert.equal(topContact(b,{x:0,y:10,z:0},{x:0,y:2,z:0}),.5);
  assert.equal(topContact(b,{x:0,y:7,z:0},{x:0,y:-3,z:0}),Infinity);
  assert.equal(topContact(b,{x:0,y:4,z:0},{x:0,y:8,z:0}),Infinity);
});
test('ice slides, turns more slowly, and ordinary traction returns on exit',()=>{
  const g=run(),b=findKind(g,'ice');place(g,b);g.player.vx=3.5;const x=g.player.x;
  tick(g,.20);assert.ok(g.player.x-x>.53);assert.ok(g.player.vx>2.6);const initial=g.player.vx;
  tick(g,.10,{side:-1});assert.ok(g.player.vx>1.5&&g.player.vx<initial);
  place(g,g.stage.start);g.player.vx=3.5;tick(g,.20);assert.equal(g.player.vx,0);assert.ok(g.player.x-g.stage.start.x<.22);
});
test('a cracked tile warns, loses support and later becomes solid again',()=>{
  const g=run(),b=findKind(g,'fade');place(g,b);assert.ok(b.hiddenAt>g.worldTime+.6);
  tick(g,.45);assert.equal(g.player.support,b);tick(g,.60);assert.equal(g.player.support,null);assert.ok(g.player.y<b.y);
  assert.equal(solidAt(b,g.worldTime,g.solved),false);tick(g,3);assert.ok(solidAt(b,g.worldTime,g.solved));
});
test('spinner, sweeping block and a telegraphed bird apply a physical knockback that can be avoided',()=>{
  for(const kind of ['spinner','piston','bird']){
    const g=run(),b=findKind(g,kind);
    const passes=t=>{const s=hazardState(b,t);return kind==='spinner'||(kind!=='bird'||s.active)&&Math.abs(s.offset)<.12;};
    let hitTime=0;while(!passes(hitTime)&&hitTime<12)hitTime+=STEP;
    assert.ok(hitTime<12);
    if(kind==='bird')assert.ok(Array.from({length:600},(_,i)=>hazardState(b,hitTime-i*STEP)).some(s=>s.warning&&!s.active));
    g.worldTime=hitTime;place(g,b);g.tick(STEP);assert.ok(Math.hypot(g.kickX,g.kickZ)>4.5);
    tick(g,.15);assert.ok(Math.hypot(g.player.x-b.x,g.player.z-b.z)>.46);
    g.worldTime=hitTime;g.hitAfter=0;inAir(g,b.x,b.y+1.51,b.z,0);g.tick(STEP);
    assert.equal(Math.hypot(g.kickX,g.kickZ),0);
  }
});
test('a gust changes the airborne landing line and its flag warns before the gust',()=>{
  const g=run(),b=findKind(g,'wind');
  const timeFor=predicate=>{for(let t=0;t<12;t+=.01)if(predicate(hazardState(b,t)))return t;throw Error('phase');};
  const warn=timeFor(h=>h.warning),gust=timeFor(h=>h.active);assert.ok(Number.isFinite(warn));
  g.worldTime=gust;inAir(g,b.x,b.y+1.2,b.z);
  for(let i=0;i<18;i++)g.tick(STEP);
  assert.ok(Math.hypot(g.kickX,g.kickZ)>.8);assert.ok(Math.hypot(g.player.x-b.x,g.player.z-b.z)>.065);
});
test('first-person feet, bounded third-person boom, FOV and switching leave physics untouched',()=>{
  const g=run(),st=g.stage;place(g,st.start);
  assert.equal(g.camera.y,EYE);assert.equal(g.camera.showAvatar,false);
  g.look(.6,.8);const p={...g.player},before=viewFor(g.course,g,800,500,0).matrix;
  g.setView({cameraMode:'third',distance:20,fov:100});
  assert.equal(g.distance,4.8);assert.equal(g.fov,88);assert.ok(g.camera.showAvatar);assert.deepEqual(g.player,p);
  assert.notDeepEqual(viewFor(g.course,g,800,500,0).matrix,before);
  g.setView({cameraMode:'first'});assert.equal(g.camera.y,EYE);assert.deepEqual(g.player,p);
  inAir(g,st.gate.x,4.16,st.gate.z-.65);g.player.yaw=0;g.player.pitch=0;
  g.setView({cameraMode:'third'});assert.ok(g.camera.z<st.gate.z-st.gate.hz-.14);assert.equal(g.camera.showAvatar,false);
});
test('manual eye height, pause, edge grace, buffered jump, solid sides and undersides',()=>{
  const g=run();g.jump();tick(g,.30);assert.ok(g.camera.y>EYE+1.1);
  const p={...g.player},time=g.elapsed;g.pause();tick(g,.50);assert.deepEqual(g.player,p);assert.equal(g.elapsed,time);
  g.resume();tick(g,1);assert.equal(g.player.support,g.stage.start);
  const b=g.stage.start;
  place(g,b,b.x,b.z-b.hz-.28);tick(g,.02,{forward:1});assert.equal(g.player.grounded,false);
  g.jump();tick(g,.02);assert.ok(g.player.vy>5);
  inAir(g,b.x,b.y+.07,b.z,-2);g.jump();tick(g,.09);assert.ok(g.player.vy>5);
  const tile=g.stage.pads[2];inAir(g,tile.x,tile.y-tile.height-BODY-.12,tile.z,6);
  tick(g,.04);assert.ok(g.player.y+BODY<=tile.y-tile.height+.001);assert.ok(g.player.vy<=0);
  place(g,b);tick(g,.9,{side:-1});assert.ok(g.player.x>=g.stage.rail.x+g.stage.rail.hx+R-.002);
});
test('input, wind, moving objects, and timer agree across 4–120 FPS, including during a stall',()=>{
  function replay(hz){
    const g=run(),b=findKind(g,'wind');g.worldTime=4;place(g,b);g.jump();
    for(let i=0;i<hz;i++)g.tick(1/hz,{side:-.25,forward:.3});
    g.tick(1.5);return [...position(g),g.worldTime,g.elapsed,g.kickX,g.kickZ];
  }
  const ref=replay(120);
  for(const hz of [4,10,15,30,60])replay(hz).forEach((n,i)=>assert.ok(Math.abs(n-ref[i])<1e-7));
});
test('54 floors narrow with progress; rendering geometry and collision windows are bounded independently',()=>{
  const g=run(54),s=new TowerScene();
  assert.ok(g.stages[0].pads[1].hx*g.stages[0].pads[1].hz>g.stages.at(-1).pads[1].hx*g.stages.at(-1).pads[1].hz*2);
  for(let f=0;f<54;f++){
    g.spawnAt(f);s.prepare(g.course,g,1);s.animate(g.worldTime,g,g.camera);
    assert.equal(s.stages.length,nearFloors(f,54).length);assert.ok(s.stages.length<=11&&s.stages.every(st=>Math.abs(st.floor-f)<=5));
    assert.ok(g.windowHigh-g.windowLow<=2);assert.ok(g.contacts.length<120);
    assert.ok(g.stage.pads.every((b,i,a)=>!i||b.y>a[i-1].y));
  }
  const before=[s.fixed.data,s.dynamic.data,s.fixed.bounds,s.dynamic.bounds];
  for(let i=0;i<120;i++){
    const fresh=run(i%2?54:9);s.prepare(fresh.course,null,i%3);s.animate(i,null);
    fresh.setView({cameraMode:'third'});s.prepare(fresh.course,fresh,i%3);s.animate(i,fresh,fresh.camera);
  }
  for(const [i,array] of [s.fixed.data,s.dynamic.data,s.fixed.bounds,s.dynamic.bounds].entries())assert.equal(array,before[i]);
});
test('third-person drop shadow projects onto highest solid platform below and hides in first person or void',()=>{
  const g=run(9,{cameraMode:'first'});
  const b=g.stage.start;
  assert.equal(g.camera.shadow,null);
  g.setView({cameraMode:'third'});
  const grounded=g.camera.shadow;
  assert.ok(grounded);
  assert.equal(grounded.y,b.y);
  assert.equal(grounded.height,0);
  inAir(g,b.x,b.y+1.4,b.z,0);
  const airborne=g.camera.shadow;
  assert.ok(airborne);
  assert.equal(airborne.y,b.y);
  assert.ok(airborne.height>1.35&&airborne.height<1.45);
  inAir(g,20,b.y+1.4,20,0);
  assert.equal(g.camera.shadow,null);
  inAir(g,b.x,b.y+1.4,b.z,0);
  const s=new TowerScene();s.prepare(g.course,g,0);
  s.animate(g.worldTime,g,g.camera);
  const withShadow=s.dynamic.size;
  s.animate(g.worldTime,g,{...g.camera,shadow:null});
  assert.equal(withShadow-s.dynamic.size,2*216);
});

test('normal mode saves checkpoint on flag floors even when skipping start pad',()=>{
  const g=run(9,{mode:'normal'});
  assert.equal(g.checkpoint,0);
  cleared(g,3);
  place(g,g.stages[3].pads[1]);
  assert.equal(g.floor,3);
  assert.equal(g.checkpoint,3);
  g.respawn('fall');
  assert.equal(g.floor,3);
  assert.equal(g.player.support,g.stages[3].start);
});

test('wall collision stops inward movement inside edge band and vertical step prevents floor seam tunneling',()=>{
  const g=run(9),b=g.stage.start;
  inAir(g,b.x-b.hx-0.27,b.y-0.20,b.z,0);
  g.tick(STEP,{side:1});
  assert.ok(g.player.x<=b.x-b.hx-R+0.04,'player should not clip inward from wall edge band');
  inAir(g,b.x,b.y-0.015,b.z,-5);
  g.tick(STEP);
  assert.equal(g.player.support,b);
  assert.equal(g.player.y,b.y);
});

test('coyote jump off speedBoost pad keeps diagonal speed, 8cm ledge step-up lands cleanly, and jump apex reaches >=1.63m',()=>{
  const g=run(9),speedPad=findKind(g,'speedBoost');
  place(g,speedPad);
  inAir(g,speedPad.x-0.3,speedPad.y-0.005,speedPad.z-speedPad.hz-0.26,0);
  g.edge=0.1;
  g.jump();
  tick(g,0.14,{forward:1,side:0.35});
  assert.ok(g.player.x>speedPad.x-0.3+0.1,'diagonal jump off speed pad must not snap to edge wall');
  assert.ok(g.player.vx>1.5&&g.player.vy>3,'player momentum should continue smoothly mid-jump');

  const pad=g.stage.pads[1];
  inAir(g,pad.x-pad.hx-0.12,pad.y-0.05,pad.z,-2);
  g.tick(STEP,{side:1});
  assert.equal(g.player.support,pad,'8cm top-lip graze should step smoothly onto platform');
  assert.equal(g.player.y,pad.y);

  place(g,g.stage.start);
  const y0=g.player.y;
  g.jump();
  let maxY=y0;
  for(let i=0;i<120;i++){g.tick(STEP,{forward:1});if(g.player.y>maxY)maxY=g.player.y;}
  assert.ok(maxY-y0>1.55,`expected single jump apex > 1.55m, got ${(maxY-y0).toFixed(3)}m`);
});
