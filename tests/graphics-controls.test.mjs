import test from 'node:test';
import assert from 'node:assert/strict';
import {altitudeProgress,layerFor,skyBlend} from '../docs/atmosphere.js';
import {preferences} from '../docs/preferences.js';
import {nearestCenter} from '../docs/stick-layout.js';
import {DEMO,cleanCourse} from '../docs/courses.js';
import {H} from '../docs/world.js';
import {ATLAS,ATLAS_SIZE,ATLAS_HEIGHT,tileColor,TILE} from '../docs/tiles.js';
import {TowerCore} from '../docs/core.js';
import {SoftwareView} from '../docs/software.js';
import {TowerScene} from '../docs/scenery.js';
import {viewFor} from '../docs/renderer.js';

test('legacy settings default to floating pixels. Fixed position is local and normalized',()=>{
  const upgraded=preferences({mode:'challenge',sensitivity:1.35});
  assert.equal(upgraded.stickMode,'floating');assert.equal(upgraded.graphicStyle,'pixel');
  assert.equal(upgraded.mode,'challenge');assert.equal(upgraded.sensitivity,1.35);
  const local=preferences({stickMode:'fixed',stickPosition:{x:1.4,y:-.3},graphicStyle:'flat'});
  assert.deepEqual(local.stickPosition,{x:1,y:0});assert.equal(local.graphicStyle,'flat');
  assert.equal(preferences({stickPosition:{x:'wrong',y:0}}).stickPosition,null);
  const data=cleanCourse({...DEMO,...local});
  assert.ok(!('stickMode' in data)&&!('stickPosition' in data)&&!('graphicStyle' in data));
});
test('custom circle stays in any landscape/portrait viewport and clears reserved controls on either side',()=>{
  for(const [w,h] of [[1024,640],[640,1024],[800,380]]){
    const r=48,buttons=[{left:w-130,top:h-130,right:w-20,bottom:h-20},{left:w-150,top:10,right:w-10,bottom:64},{left:10,top:85,right:145,bottom:128}];
    for(const p of [{x:w-10,y:h-10},{x:w,y:10},{x:30,y:90},{x:w*.80,y:h*.48},{x:-100,y:-200}]){
      const c=nearestCenter(p,w,h,r,buttons);
      assert.ok(c.x-r>=0&&c.y-r>=0&&c.x+r<=w&&c.y+r<=h);
      for(const b of buttons)assert.ok(c.x+r<=b.left||c.x-r>=b.right||c.y+r<=b.top||c.y-r>=b.bottom);
    }
    assert.deepEqual(nearestCenter({x:w*.7,y:h*.55},w,h,r,buttons),{x:w*.7,y:h*.55});
  }
});
test('physical height crosses five overlapping skies up and back down even on a one-floor course',()=>{
  for(const count of [1,9,54]){
    for(const [p,i] of [[0,0],[.32,1],[.52,2],[.76,3],[1,4],[.48,2],[.08,0]]){
      const a=altitudeProgress(count*H*p,count);
      const [lo,hi,t]=skyBlend(a);assert.equal(layerFor(a),i);assert.equal(t<.5?lo:hi,i);
    }
    const low=skyBlend(.214),high=skyBlend(.216);
    assert.deepEqual(low.slice(0,2),[0,1]);assert.ok(high[2]>low[2]&&high[2]-low[2]<.05);
  }
  assert.equal(layerFor(.219,0,false),0);assert.equal(layerFor(.213,1,false),1);
});
test('the production software fallback textures terrain, leaves an alpha window for sky and switches back to flat',()=>{
  const g=new TowerCore(DEMO);g.start();g.player.pitch=-.6;
  const scene=new TowerScene(),r=new SoftwareView({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
  r.resize(320,200);scene.prepare(DEMO,g,0);scene.animate(0,g,g.camera,1.6);
  const v=viewFor(DEMO,g,320,200,0);v.hasSky=true;v.pixel=true;r.draw(scene,v);
  const textured=r.pixels.slice();assert.ok(textured.some(c=>c===0));const colored=new Set(textured).size;
  v.pixel=false;r.draw(scene,v);assert.ok(new Set(r.pixels).size<colored);assert.notDeepEqual(r.pixels,textured);
  v.pixel=true;r.draw(scene,v);assert.deepEqual(r.pixels,textured);
  assert.equal(ATLAS.length,ATLAS_SIZE*ATLAS_HEIGHT*4);
  assert.notEqual(tileColor(TILE.soil,0,0),tileColor(TILE.soil,0,13));
});
