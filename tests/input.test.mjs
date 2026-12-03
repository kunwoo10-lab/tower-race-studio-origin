import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PlayerControls} from '../docs/controls.js';
import {TowerCore} from '../docs/core.js';
import {DEMO} from '../docs/courses.js';
import {checkSimultaneous} from './input-scenario.mjs';
test('short moves and jumps between slow display frames use their actual press and release times',()=>{
  function run(hz){
    globalThis.window=new EventTarget();
    globalThis.document=Object.assign(new EventTarget(),{querySelector:()=>null,pointerLockElement:null});
    const el=()=>Object.assign(new EventTarget(),{classList:{remove(){}},style:{}});
    const game=new TowerCore(DEMO);game.start(0);
    const controls=new PlayerControls({area:el(),stick:el(),knob:el(),button:el(),getGame:()=>game,
      sensitivity:()=>1,shortcut:()=>{},beforeInput:e=>game.advanceTo(e.timeStamp,controls.input())});
    const timeline=[[100,'keydown','KeyW'],[255,'keydown','Space'],[270,'keyup','Space'],[318,'keyup','KeyW']];
    for(let i=1;i<=hz;i++)timeline.push([i*1000/hz,'frame']);
    for(const [time,type,code] of timeline.sort((a,b)=>a[0]-b[0])){
      if(type==='frame')game.advanceTo(time,controls.input());
      else{
        const event=Object.assign(new Event(type,{cancelable:true}),{code,repeat:false});
        Object.defineProperty(event,'timeStamp',{value:time});
        window.dispatchEvent(event);
      }
    }
    const result=[game.player.z,game.player.y,game.jumpedAt,game.elapsed];
    game.pause();game.resume(9000);game.advanceTo(8800,{});game.advanceTo(9100,{});
    assert.ok(Math.abs(game.elapsed-1.1)<.0001);
    return result;
  }
  try{
    const slow=run(2),fast=run(60);
    assert.ok(slow[0]<5&&slow[2]>0);
    for(let i=0;i<slow.length;i++)assert.ok(Math.abs(slow[i]-fast[i])<1e-8);
  }finally{delete globalThis.window;delete globalThis.document;}
});
test('three simultaneous pointers, one jump per press, independent cancellation and quiz controls',()=>{
  globalThis.window=Object.assign(new EventTarget(),{innerWidth:1024,innerHeight:640});
  globalThis.document=Object.assign(new EventTarget(),{querySelector:()=>null,pointerLockElement:null});
  const el=()=>Object.assign(new EventTarget(),{style:{},classList:{add(){},remove(){}},clientWidth:1024,clientHeight:640,getBoundingClientRect:()=>({left:15,top:500,width:100,height:100}),setPointerCapture(){},hasPointerCapture(){return false;}});
  const area=el(),stick=el(),button=el(),game=new TowerCore(DEMO);game.start();
  const controls=new PlayerControls({area,stick,button,knob:el(),getGame:()=>game,sensitivity:()=>1,shortcut:()=>{}});
  const fire=(el,type,id,x,y)=>el.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{pointerId:id,clientX:x,clientY:y,pointerType:'touch',button:0}));
  assert.equal(checkSimultaneous(controls,game,area,stick,button,fire).length,7);
  let jumps=0,chosen=null,reading=false;
  const originalJump=game.jump.bind(game);
  game.jump=()=>{jumps++;return originalJump();};
  game.answer=option=>{chosen=option;};
  controls.reading=()=>reading;
  const key=(type,code,repeat=false)=>window.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code,repeat}));
  key('keydown','Space');key('keydown','Space',true);key('keydown','Space');
  for(let i=0;i<250;i++)game.tick(1/120,controls.input());
  assert.equal(jumps,1);
  key('keyup','Space');key('keydown','Space');key('keyup','Space');assert.equal(jumps,2);
  fire(button,'pointerdown',77,600,500);fire(button,'pointerdown',77,600,500);
  for(let i=0;i<250;i++)game.tick(1/120,controls.input());
  assert.equal(jumps,3);fire(button,'pointercancel',77,600,500);
  fire(button,'pointerdown',78,600,500);fire(button,'pointerup',78,600,500);assert.equal(jumps,4);
  reading=true;key('keydown','KeyW');key('keydown','Space');fire(button,'pointerdown',79,600,500);
  key('keydown','Digit2');assert.equal(chosen,1);assert.equal(jumps,4);assert.equal(controls.roles.ids.jump,null);
  reading=false;assert.equal(controls.input().forward,0);
  delete globalThis.window;delete globalThis.document;
});
