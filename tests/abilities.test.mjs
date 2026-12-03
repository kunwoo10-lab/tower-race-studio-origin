import test from 'node:test';
import assert from 'node:assert/strict';
import {TowerCore,DOUBLE_JUMP_COOLDOWN,GRIP_DURATION,GRIP_COOLDOWN} from '../docs/core.js';
import {DEMO} from '../docs/courses.js';
import {STEP,beatState,solidAt,hazardState} from '../docs/world.js';
import {drawingSize} from '../docs/renderer.js';
import {TouchRoles} from '../docs/controls.js';

const course={...DEMO,questions:Array(40).fill(DEMO.questions[0])};
function run(character){const game=new TowerCore(course,{character});game.start(0);return game;}
function stand(game,pad,x=pad.x,z=pad.z){
  Object.assign(game.player,{x,y:pad.y,z,vx:0,vy:0,vz:0});
  Object.assign(game.previous,{x,y:pad.y,z});
  game.leaveHeight=pad.y;game.kickX=game.kickZ=0;game.land(pad);
}
function pad(g,kind){return g.stages.flatMap(s=>s.solids).find(b=>b.kind===kind);}
function advance(g,seconds){for(let left=seconds;left>0;left-=1)g.tick(Math.min(1,left));}
test('four touch roles own different fingers and cancel independently',()=>{
  const roles=new TouchRoles();
  for(const [i,role] of ['stick','look','jump','ability'].entries())assert.ok(roles.begin(role,i,10,15));
  roles.moveStick(0,.4,-1);const axis=roles.axis;assert.deepEqual(roles.moveLook(1,25,5),[15,-10]);
  assert.equal(roles.moveLook(3,0,0),null);assert.equal(roles.end(3),'ability');
  assert.deepEqual(roles.axis,axis);assert.equal(roles.ids.jump,2);roles.reset();assert.equal(roles.axis.forward,0);
});
test('Mint double jump enforces its cooldown across landings and only works in mid-air',()=>{
  const g=run(0);g.jump();g.tick(.24);assert.ok(g.useAbility());const v=g.player.vy;
  assert.equal(g.useAbility(),false);assert.ok(g.doubleJumpCooldown>DOUBLE_JUMP_COOLDOWN-.1);
  g.tick(.08);assert.ok(g.player.vy<v);
  g.tick(1.2);assert.ok(g.player.grounded);
  // Still cooling down right after landing.
  g.jump();g.tick(.2);assert.equal(g.doubleJump(),false);assert.ok(g.doubleJumpCooldown>0);
  // After cooldown completes, double jump is ready again.
  advance(g,DOUBLE_JUMP_COOLDOWN);assert.ok(g.player.grounded);assert.equal(g.doubleJumpCooldown,0);
  g.jump();g.tick(.2);assert.ok(g.doubleJump());
  const other=run(1);other.jump();other.tick(.22);assert.equal(other.doubleJump(),false);
});
test('ordinary jumps have 140 ms edge grace and one buffered landing input',()=>{
  for(const [time,jumped] of [[.125,true],[.16,false]]){
    const g=run(1),p=g.player;p.z=g.stage.start.z-g.stage.start.hz-.40;
    g.leaveSupport(.14);g.tick(time);g.jump();g.tick(.012);assert.equal(p.vy>0,jumped);
  }
  const g=run(1),b=g.stage.start;g.leaveSupport(0);g.player.y=b.y+.10;g.player.vy=-2;
  g.jump();g.tick(.075);assert.ok(g.player.vy>6);g.tick(1);assert.equal(g.player.support,b);
});
test('Coral activates grip for its duration, reduces push to 40%, grips near edges, then cools down',()=>{
  const measures=[0,1].map(c=>{
    const g=run(c),belt=pad(g,'conveyor');stand(g,belt);
    if(c===1)assert.ok(g.useAbility());
    g.tick(.20);
    const delta=Math.hypot(g.player.x-belt.x,g.player.z-belt.z);
    const wall=pad(g,'piston');let t=0;while(Math.abs(hazardState(wall,t).offset)>.05)t+=STEP;
    g.worldTime=t;if(c===1){g.gripUntil=t+GRIP_DURATION;g.gripReadyAt=g.gripUntil+GRIP_COOLDOWN;}
    stand(g,wall);g.hitAfter=0;g.tick(STEP);
    return [delta,Math.hypot(g.kickX,g.kickZ)];
  });
  for(let i=0;i<2;i++)assert.ok(Math.abs(measures[1][i]/measures[0][i]-.40)<.002);
  for(const [activate,shouldGrip] of [[false,false],[true,true]]){
    const g=run(1),b=g.stage.start;
    if(activate)assert.ok(g.useAbility());
    stand(g,b,b.x+b.hx+.34);g.leaveSupport(0);g.player.y=b.y+.03;g.player.vy=-4;g.tick(.04);
    assert.equal(g.player.support===b,shouldGrip);if(shouldGrip)assert.ok(g.player.x<=b.x+b.hx);
  }
  // Duration & cooldown cycle.
  const g=run(1);assert.equal(g.gripActive,false);
  assert.ok(g.useAbility());assert.equal(g.gripActive,true);assert.equal(g.useAbility(),false);
  advance(g,GRIP_DURATION+.05);assert.equal(g.gripActive,false);assert.ok(g.gripCooldown>GRIP_COOLDOWN-.2);
  assert.equal(g.useAbility(),false);
  advance(g,GRIP_COOLDOWN+.05);assert.equal(g.gripCooldown,0);assert.ok(g.useAbility());
});
test('purple warp portal blocks are completely removed from all floors',()=>{
  const g=run(0);
  const portals=g.stages.flatMap(s=>[...s.solids,...s.extras]).filter(b=>b.kind==='portal'||b.kind==='portalExit');
  assert.equal(portals.length,0);
});
test('Lilac eliminates only a wrong option and recharges on the fifth solved question',()=>{
  const g=run(2);
  for(let i=0;i<5;i++){
    stand(g,g.stages[i].plaza);
    if(i===0){assert.ok(g.useAbility());const hidden=g.eliminated.get(i);
      assert.notEqual(hidden,g.question.answer);assert.equal(g.answer(hidden),false);assert.equal(g.wrong,0);}
    else assert.equal(g.useAbility(),false);
    assert.ok(g.answer(g.question.answer));
  }
  stand(g,g.stages[5].plaza);assert.equal(g.hintStock,1);assert.ok(g.useAbility());
});
test('phase timing, fade and timed bridge affect collisions',()=>{
  const g=run(1),red=pad(g,'beatRed'),blue={...red,kind:'beatBlue'};
  for(let i=0;i<500;i++){const t=i*.017;assert.notEqual(solidAt(red,t,g.solved),solidAt(blue,t,g.solved));assert.equal(solidAt(red,t,g.solved),solidAt(red,t+3.6,g.solved));}
  assert.ok(Array.from({length:360},(_,i)=>beatState(red,i/100)).some(s=>s.warning&&s.solid));
  const fade=pad(g,'fade');stand(g,fade);assert.equal(solidAt(fade,.99,g.solved),true);assert.equal(solidAt(fade,1,g.solved),false);assert.equal(solidAt(fade,4,g.solved),true);
  const button=pad(g,'switch');stand(g,button);assert.ok(solidAt(button.bridge,6.99,g.solved));assert.equal(solidAt(button.bridge,7,g.solved),false);
});
test('tablet default respects its pixel budget and independent DPR cap',()=>{
  assert.deepEqual(drawingSize(400,240,1,false,3,'tablet'),[500,300]);
  assert.deepEqual(drawingSize(400,240,1,false,3,'balanced'),[600,360]);
  const [w,h]=drawingSize(2000,1200,1,false,3,'tablet');assert.ok(w*h<=960*600);
});
