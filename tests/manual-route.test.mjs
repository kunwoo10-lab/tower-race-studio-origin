import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TowerCore} from '../docs/core.js';
import {BUILT_IN_COURSES, DEMO} from '../docs/courses.js';
import {STEP,solidAt} from '../docs/world.js';

function aim(pad) {
  if (pad.kind === 'spinner') {
    const side = pad.index === 5 ? -1 : 1;
    return {x:pad.x+pad.hx-.47,z:pad.z+side*(pad.hz-.25)};
  }
  if (pad.kind.startsWith('beat') && pad.next) {
    const dx=pad.next.x-pad.x, dz=pad.next.z-pad.z;
    return {
      x:pad.x+Math.sign(dx)*Math.min(Math.abs(dx)*.4,pad.hx*.53),
      z:pad.z+Math.sign(dz)*Math.min(Math.abs(dz)*.4,pad.hz*.53)
    };
  }
  return pad;
}

function takeoff(from,to) {
  if (from.kind==='spinner') return {x:from.x+from.hx-.25,z:from.z+from.hz-.46};
  const target=aim(to), dx=target.x-from.x, dz=target.z-from.z;
  if (from.kind==='rotor') {
    const reach=Math.min(from.hx,from.hz)*.76, length=Math.hypot(dx,dz)||1;
    return {x:from.x+(dx/length)*reach,z:from.z+(dz/length)*reach};
  }
  return {
    x:from.x+Math.sign(dx)*Math.min(Math.abs(dx),from.hx-.22),
    z:from.z+Math.sign(dz)*Math.min(Math.abs(dz),from.hz-.22)
  };
}

// Make ordinary look, joystick and jump inputs. Touch direction updates at 30 Hz;
// feet, gravity and contacts run in the game's own 120 Hz fixed steps.
class Walker {
  constructor(game) { this.game=game;this.steps=0;this.axes={forward:0,side:0}; }

  move(target,gain=1) {
    const g=this.game, p=g.player;
    if (this.steps%4===0) {
      const dx=target.x-p.x, dz=target.z-p.z;
      if (Math.hypot(dx,dz)>.05) {
        const yaw=Math.atan2(dx,-dz)-p.yaw;
        g.look(Math.atan2(Math.sin(yaw),Math.cos(yaw)),0);
      }
      const s=Math.sin(p.yaw), c=Math.cos(p.yaw);
      const forward=(s*dx-c*dz)*gain, side=(c*dx+s*dz)*gain;
      const length=Math.max(1,Math.hypot(forward,side));
      this.axes={forward:forward/length,side:side/length};
    }
    g.tick(STEP,this.axes);this.steps++;
  }

  waitForBeat(from,to) {
    if (!to.kind.startsWith('beat')) return;
    const available=()=>[.58,1,1.28,1.48,1.65].every(dt=>solidAt(to,this.game.worldTime+dt,this.game.solved));
    for (let i=0;i<6/STEP&&!available();i++) this.move(takeoff(from,to));
    assert.ok(available(),'beat gives a landing and takeoff window');
  }

  cross(from,to) {
    const g=this.game;
    this.waitForBeat(from,to);
    const tolerance=from.kind.startsWith('beat')?.43:from.kind==='rotor'?.27:.12;
    for (let i=0;i<220;i++) {
      const edge=takeoff(from,to);
      if (Math.hypot(g.player.x-edge.x,g.player.z-edge.z)<tolerance) break;
      this.move(edge,from.kind==='ice'?.68:1.05);
      if (g.player.support!==from) break;
    }
    this.waitForBeat(from,to);
    const label='floor '+(g.floor+1)+' '+from.kind+' → '+to.kind;
    assert.ok(g.player.support===from || (!g.player.grounded&&g.edge>0&&g.departure===from),'takeoff '+label);
    // Commit toward the exit on a turning floor, rather than aiming at its moving corner.
    if (from.kind==='rotor') {
      for (let i=0;i<10&&g.player.support===from;i++) this.move(aim(to));
    }
    g.jump();
    for (let i=0;i<280;i++) {
      this.move(aim(to),1.08);
      if (g.player.support===to || (to.destination&&g.player.support===to.destination)) return;
      if (i>5&&(g.player.grounded||g.player.y<from.y-1.72)) break;
    }
    assert.fail('landing '+label);
  }
}

const cases=[[1,'normal',0],[6,'normal',0],[9,'challenge',1],[40,'normal',0],[51,'normal',1],[54,'normal',2],[54,'challenge',1]];
for (const [length,mode,character] of cases) {
  test(length+' floors in '+mode+' through the obstacles, quiz and open gate',()=>{
    const course={...DEMO,checkpointEvery:3,questions:Array.from({length},(_,i)=>DEMO.questions[i%DEMO.questions.length])};
    const checkpoints=[];
    const g=new TowerCore(course,{mode,character},(event,data)=>{
      if (event==='checkpoint') checkpoints.push(data.floor);
    });
    const walker=new Walker(g);
    g.start(0);
    for (let floor=0;floor<length;floor++) {
      const stage=g.stages[floor];
      assert.equal(g.floor,floor);
      for (let i=1;i<stage.pads.length;i++) walker.cross(stage.pads[i-1],stage.pads[i]);
      assert.ok(g.canAnswer);
      if (length===9&&floor===1) {
        for (let i=0;i<85;i++) walker.move(stage.plaza);
        assert.ok(g.answer((g.question.answer+1)%3));
        for(let i=0;i<240&&!g.player.grounded;i++) g.tick(STEP);
        const lower=g.stages[0];
        assert.ok(g.player.support===lower.plaza);assert.equal(g.solved.size,1);
        const route=[lower.plaza,lower.answers[g.course.questions[0].answer],...lower.exits,stage.start,...stage.pads.slice(1)];
        for (let i=1;i<route.length;i++) walker.cross(route[i-1],route[i]);
        assert.ok(g.canAnswer);assert.equal(g.wrong,1);
      }
      if (floor%2===0) {
        const before=[g.player.x,g.player.y,g.player.z];
        assert.ok(g.answer(g.question.answer));
        assert.deepEqual([g.player.x,g.player.y,g.player.z],before);
        for (let i=0;i<18;i++) g.tick(STEP);
        assert.equal(g.player.y,before[1]);assert.equal(g.floor,floor);
      }
      const choice=stage.answers[g.question.answer];
      walker.cross(stage.plaza,choice);
      assert.ok(g.solved.has(floor));
      const path=[choice,...stage.exits,stage.summit||g.stages[floor+1].start];
      for (let i=1;i<path.length;i++) walker.cross(path[i-1],path[i]);
    }
    assert.equal(g.status,'won');assert.equal(g.solved.size,length);
    const expected=Math.floor((length-1)/course.checkpointEvery);
    assert.deepEqual(checkpoints,mode==='challenge'?[]:Array.from({length:expected},(_,i)=>(i+1)*course.checkpointEvery));
  });
}

test('built-in Hard 20-floor challenge mode remains completable end-to-end without double jump',()=>{
  const g=new TowerCore(BUILT_IN_COURSES[2],{mode:'challenge',character:1});
  const walker=new Walker(g);
  g.start(0);
  for(let floor=0;floor<20;floor++){
    const stage=g.stages[floor];
    assert.equal(g.floor,floor);
    for(let i=1;i<stage.pads.length;i++)walker.cross(stage.pads[i-1],stage.pads[i]);
    const choice=stage.answers[g.question.answer];
    walker.cross(stage.plaza,choice);
    assert.ok(g.solved.has(floor));
    const path=[choice,...stage.exits,stage.summit||g.stages[floor+1].start];
    for(let i=1;i<path.length;i++)walker.cross(path[i-1],path[i]);
  }
  assert.equal(g.status,'won');
  assert.equal(g.solved.size,20);
});
