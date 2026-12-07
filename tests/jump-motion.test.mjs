import test from 'node:test';
import assert from 'node:assert/strict';
import {TowerCore} from '../docs/core.js';
import {TowerScene} from '../docs/scenery.js';
import {DEMO} from '../docs/courses.js';
import {viewFor} from '../docs/renderer.js';
import {EYE,STEP,makeFloor} from '../docs/world.js';

const course={...DEMO,questions:Array(54).fill(DEMO.questions[0])};
function start(){
  const g=new TowerCore(course);g.start();return g;
}
function advance(g,steps){for(let i=0;i<steps;i++)g.tick(STEP);}

test('a pressed jump lifts, tucks, braces and settles at landing independently of camera and display rate',()=>{
  const full=start(),quiet=start();
  assert.equal(full.camera.showHands,false);
  full.jump();quiet.jump();
  let peak=0,touch=0,lift=0,tuck=0,brace=0,compression=0;
  for(let frame=1;frame<=72;frame++){
    full.tick(1/60);quiet.tick(1/60);
    quiet.setView({cameraMode:frame%2===0?'third':'first'});
    const eye=full.camera,still=quiet.cameraFor(true);
    peak=Math.max(peak,full.player.y);
    if(full.player.grounded&&!touch)touch=frame;
    const pose=eye.pose;
    if(frame<=12)lift=Math.max(lift,pose.lift);
    if(frame>12&&frame<=30)tuck=Math.max(tuck,pose.tuck);
    if(!full.player.grounded&&full.player.vy<0)brace=Math.max(brace,pose.brace);
    if(touch)compression=Math.max(compression,pose.compression);
    assert.equal(still.fovLift,0);assert.equal(still.showHands,false);
    assert.equal(full.player.y,quiet.player.y);
    assert.equal(full.player.vy,quiet.player.vy);
    assert.ok(Math.abs(eye.y-eye.foot.y-EYE)<=.079);
    assert.ok(eye.fovLift>=0&&eye.fovLift<=2);
  }
  assert.ok(peak>1.55&&peak<1.64);assert.ok(touch>=45&&touch<=47);
  assert.ok(Math.min(lift,tuck,brace,compression)>.9);
  assert.equal(full.camera.showHands,false);assert.equal(full.camera.y,EYE);
  for(const hz of [15,30,60,120]){
    const g=start();g.jump();for(let i=0;i<hz/3;i++)g.tick(1/hz);
    const pose=g.camera.pose;
    assert.ok(pose.tuck>.98);
    g.pause();g.tick(1);assert.deepEqual(g.camera.pose,pose);
    g.spawnAt(0);assert.deepEqual(g.camera.pose,{lift:0,tuck:0,brace:0,compression:0});
  }
});

test('a walk-off produces a fall and landing without the jump takeoff animation',()=>{
  const g=start(),b=g.stage.start;
  g.player.z=b.z-b.hz+.04;
  for(let i=0;i<35;i++)g.tick(STEP,{forward:1});
  assert.equal(g.player.grounded,false);
  assert.equal(g.camera.pose.lift,0);assert.equal(g.camera.pose.tuck,0);assert.ok(g.camera.pose.brace>0);
});

test('first-person hands stay at the sides and third-person block limbs change pose in mid-air',()=>{
  const g=start(),scene=new TowerScene(),aspect=1.6;
  scene.prepare(course,g,0);scene.animate(0,g,g.camera,aspect);
  assert.equal(scene.dynamic.size,0);
  g.jump();advance(g,17);
  for(const pitch of [-1.33,-.24,.93]){
    g.player.pitch=pitch;
    const eye=g.camera,m=viewFor(course,g,800,500,g.worldTime,false,eye).matrix;
    scene.animate(g.worldTime,g,eye,aspect);
    const mesh=scene.dynamic;
    assert.equal(mesh.size,4*216);
    let leftVisible=false,rightVisible=false;
    for(let i=0;i<mesh.size;i+=6){
      const x=mesh.data[i],y=mesh.data[i+1],z=mesh.data[i+2];
      const depth=m[3]*x+m[7]*y+m[11]*z+m[15];
      const side=(m[0]*x+m[4]*y+m[8]*z+m[12])/depth;
      const height=(m[1]*x+m[5]*y+m[9]*z+m[13])/depth;
      assert.ok(depth>.065&&Math.abs(side)>.35);
      if(height>=-1&&height<0&&Math.abs(side)<1){
        if(side<0)leftVisible=true;else rightVisible=true;
      }
    }
    assert.ok(leftVisible&&rightVisible);
    scene.animate(g.worldTime,g,g.cameraFor(true),aspect);
    assert.equal(scene.dynamic.size,0);
  }
  g.player.pitch=-.24;g.setView({cameraMode:'third'});
  const early=g.camera;
  scene.animate(g.worldTime,g,early,aspect);
  const kneeRise=scene.dynamic.bounds[1]-early.foot.y;
  advance(g,24);
  const apex=g.camera;scene.animate(g.worldTime,g,apex,aspect);
  assert.ok(apex.showAvatar);
  assert.ok(Math.abs(scene.dynamic.bounds[1]-apex.foot.y-kneeRise)>.007);
});

test('stepping stones shrink horizontally while question plazas and recovery ledges support a retry',()=>{
  const early=makeFloor(0,3,false,54),late=makeFloor(53,3,false,54);
  const area=pad=>4*pad.hx*pad.hz;
  assert.ok(early.pads.slice(1).every(p=>Math.min(p.hx,p.hz)*2>=1.88));
  assert.ok(area(late.pads[1])<area(early.pads[1])*.45);
  assert.ok(area(early.plaza)>early.answers.reduce((sum,p)=>sum+area(p),0)*2);
  assert.ok(early.catchPad&&area(early.catchPad)>3);
  assert.ok(early.answers.every(p=>area(p)<2.55*2.95*.72));
  assert.ok(late.exits[1].hx*2>1.6);
});
