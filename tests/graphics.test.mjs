import {test} from 'node:test';import assert from 'node:assert/strict';
import {WebGLView} from '../docs/gl.js';import {SoftwareView} from '../docs/software.js';
import {TowerScene} from '../docs/scenery.js';import {viewFor} from '../docs/renderer.js';import {TowerCore} from '../docs/core.js';import {DEMO} from '../docs/courses.js';
test('WebGL buffer allocations plateau after warmup across 120 restarts and release on disposal',()=>{
 const handles=new Map(),textures=new Set();let bound,allocations=0;const noop=()=>{};
 const gl={createTexture:()=>{const t={};textures.add(t);return t;},deleteTexture:t=>textures.delete(t),createShader:()=>({}),createProgram:()=>({}),getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:(_,n)=>n==='aPos'?0:1,getUniformLocation:(_,n)=>n,
 createBuffer:()=>{const x={};handles.set(x,0);return x;},bindBuffer:(_,x)=>{bound=x;},bufferData:(_,v)=>{allocations++;handles.set(bound,typeof v==='number'?v:v.byteLength);},deleteBuffer:x=>handles.delete(x)};
 for(const n of ['shaderSource','compileShader','deleteShader','attachShader','linkProgram','deleteProgram','useProgram','clearColor','clear','enableVertexAttribArray','disableVertexAttribArray','vertexAttribPointer','uniform1f','uniform2f','uniformMatrix4fv','drawArrays','bindTexture','texImage2D','texParameteri','uniform1i','uniform3fv','enable','disable','bufferSubData','viewport'])gl[n]=noop;
 const r=new WebGLView({getContext:()=>gl});r.resize(800,500);
 const c={...DEMO,questions:Array(54).fill(DEMO.questions[0])},scene=new TowerScene(),g=new TowerCore(c);
 function draw(game){scene.prepare(c,game,0);scene.animate(game?.worldTime||0,game,game?.camera);r.draw(scene,viewFor(c,game,800,500,0));}
 for(let f=0;f<54;f++){g.spawnAt(f);draw(g);}draw(null);const warm=allocations,bytes=[...handles.values()];
 for(let i=0;i<120;i++){const fresh=new TowerCore(c);fresh.start();draw(fresh);fresh.spawnAt(26);draw(fresh);draw(null);}
 assert.equal(handles.size,5);assert.equal(textures.size,1);assert.equal(allocations,warm);assert.deepEqual([...handles.values()],bytes);r.dispose();assert.equal(handles.size,0);assert.equal(textures.size,0);
});
test('software depth buffer and fixed geometry cache remain valid on camera changes',()=>{
 function cpu(){const c={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})};const v=new SoftwareView(c);v.resize(240,150);return v;}
 const g=new TowerCore(DEMO),s=new TowerScene(),cached=cpu();g.spawnAt(4);g.start();s.prepare(DEMO,g,0);s.animate(0,g);
 let v=viewFor(DEMO,g,240,150,0);cached.draw(s,v);assert.ok(new Set(cached.pixels).size>30);const first=cached.pixels.slice();
 s.animate(1.25,g);cached.draw(s,v);const second=cpu();second.draw(s,v);assert.deepEqual(cached.pixels,second.pixels);
 g.look(.8,.35);v=viewFor(DEMO,g,240,150,1.25);cached.draw(s,v);const fresh=cpu();fresh.draw(s,v);assert.deepEqual(cached.pixels,fresh.pixels);assert.notDeepEqual(cached.pixels,first);
});
