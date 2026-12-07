import {cameraMatrix,lookAt} from './mesh.js';
import {TowerScene} from './scenery.js';
import {WebGLView} from './gl.js';
import {SoftwareView} from './software.js';
import {H} from './world.js';
import {Atmosphere,altitudeProgress} from './atmosphere.js';
import {GimmickSprites} from './gimmicks.js';
export function viewFor(course,game,w,h,t,reduced=false,camera=null){
  const aspect=w/h;let eye,near=.065,far=135,fov=75,ox=0,oy=0;
  if(game){eye=camera||game.cameraFor(reduced);fov=Math.min(88,game.fov+eye.fovLift);}
  else{const count=Math.min(9,Math.max(1,course?.questions.length||1)),tower=count*H,center=tower*.49+.6,dist=Math.max(35,21+tower*1.12),angle=-.66+(reduced?0:.052*Math.sin(t*.09));
    eye=lookAt(Math.sin(angle)*dist,center+dist*.32,Math.cos(angle)*dist,0,center,0);near=.5;far=240;fov=aspect<1?55:47;ox=aspect>1.05?.38:0;oy=aspect<1?.36:.015;}
  const floors=game?.stages.length||Math.min(9,Math.max(1,course?.questions.length||1));
  return {matrix:cameraMatrix(eye,aspect,fov,near,far,ox,oy),eye,pitch:eye.pitch,fov,aspect,ox,oy,near,far,
    theme:(game?.course?.id||course?.id)==='allstar-hell-20'?'hell':'default',
    progress:game?altitudeProgress(eye.foot.y,floors):.055,towerHeight:floors*H,
    fogNear:game?43:84,fogFar:game?117:201};
}
export function drawingSize(w,h,scale,cpu,dpr=1,preset='balanced'){const tablet=preset==='tablet',budget=cpu?540*340:tablet?960*600:1280*800,m=Math.min(Math.min(tablet?1.25:1.5,Math.max(1,dpr)),Math.sqrt(budget/Math.max(1,w*h)))*scale;
  return [Math.max(2,2*Math.floor(w*m/2)),Math.max(2,2*Math.floor(h*m/2))];}
export class TowerRenderer{
  constructor(gpu,cpu,notify,skyCanvas=null,spriteCanvas=null){this.preset='tablet';this.pixel=true;this.touring=false;this.atmosphere=skyCanvas?new Atmosphere(skyCanvas):null;this.atmosphere?.ready.then(()=>{this.dirty=true;});this.sprites=spriteCanvas?new GimmickSprites(spriteCanvas):null;this.sprites?.ready.then(()=>{this.dirty=true;});this.gpu=gpu;this.cpu=cpu;this.notify=notify;this.scene=new TowerScene();this.character=0;const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');this.reduced=motionPreference.matches;
    motionPreference.addEventListener?.('change',e=>{this.reduced=e.matches;this.dirty=true;});
    this.samples=new Float32Array(150);this.resetMeter();this.select();window.addEventListener('resize',()=>this.resize());
    gpu.addEventListener('webglcontextlost',e=>{e.preventDefault();this.select(true);this.notify?.(this.note);});
    gpu.addEventListener('webglcontextrestored',()=>{this.select();this.notify?.(this.note||'WebGL 연결을 복구했어요.');});}
  select(lost=false){this.view?.dispose();this.view=null;this.note='';this.scale=1;let reason='';
    if(!lost)try{this.view=new WebGLView(this.gpu);}catch(e){reason=e.message;}
    if(!this.view){this.note=lost?'WebGL 연결이 끊겨 간이 3D로 전환했어요.':reason==='WebGL unavailable'?'이 브라우저에서 WebGL을 사용할 수 없어 간이 3D로 실행합니다.':'WebGL 그래픽을 초기화하지 못해 간이 3D로 실행합니다.';
      try{this.view=new SoftwareView(this.cpu);}catch{this.note='3D 화면을 시작할 수 없어요. Chrome이나 삼성 인터넷에서 다시 열어 주세요.';}}
    this.isCPU=this.view?.canvas===this.cpu;this.gpu.hidden=this.view?.canvas!==this.gpu;this.cpu.hidden=!this.isCPU;this.initialSize=true;this.resize();this.resetMeter();}
  resize(){if(!this.view)return;const c=this.view.canvas,rect=c.getBoundingClientRect();this.w=Math.max(1,rect.width);this.h=Math.max(1,rect.height);
    const [w,h]=drawingSize(this.w,this.h,this.scale,this.isCPU,window.devicePixelRatio,this.preset);if(this.initialSize||w!==c.width||h!==c.height){this.view.resize(w,h);this.atmosphere?.resize(w,h);this.sprites?.resize(w,h);this.initialSize=false;}this.dirty=true;}
  resetMeter(){this.n=this.cursor=this.last=this.next=this.adaptAt=this.fast=this.since=0;}
  sample(now,ms){if(!(ms>0&&ms<1500))return;this.samples[this.cursor]=ms;this.cursor=(this.cursor+1)%this.samples.length;this.n=Math.min(this.n+1,this.samples.length);this.since++;
    if(!this.adaptAt)this.adaptAt=now;if(now-this.adaptAt<2400||this.since<8)return;
    this.adaptAt=now;const a=[],count=Math.min(this.since,55,this.n);this.since=0;
    for(let i=1;i<=count;i++)a.push(this.samples[(this.cursor-i+this.samples.length)%this.samples.length]);a.sort((x,y)=>x-y);
    const m=a[Math.floor(count*.5)],p=a[Math.floor(count*.9)];this.fast=m<34.5&&p<36?this.fast+1:0;
    const target=m>36.5||p>48?Math.max(.52,this.scale-.12):this.fast>=4?Math.min(1,this.scale+.08):this.scale;
    if(target!==this.scale){this.scale=target;this.fast=0;this.resize();}}
  stats(){const a=Array.from(this.samples.subarray(0,this.n));return {name:this.view?.name||'사용 불가',width:this.view?.canvas.width||0,height:this.view?.canvas.height||0,fps:a.length>=8?Math.round(1000*a.length/a.reduce((s,t)=>s+t,0)):null};}
  render(now,game){if(!this.view||document.hidden)return;if(game!==this.lastGame){this.lastGame=game;this.resetMeter();this.dirty=true;}
    const live=game?.status==='playing'||this.touring;if(!this.dirty&&((game&&!live)||(!game&&document.querySelector('dialog[open]'))))return;
    const interval=live?(this.isCPU||this.preset==='tablet'?1000/30:1000/60):this.reduced?1000:1000/18;if(now+1<this.next&&!this.dirty)return;
    this.next=Math.max(this.next+interval,now+interval*.5);if(live&&this.last)this.sample(now,now-this.last);this.last=live?now:0;
    const t=game?game.worldTime:now*.001;const camera=game?.cameraFor(this.reduced);this.scene.prepare(this.course,game,this.character);this.scene.animate(t,game,camera,this.w/this.h);
    const view=viewFor(this.course,game,this.w,this.h,t,this.reduced,camera);
    view.pixel=this.pixel;view.hasSky=this.atmosphere?.draw(view,this.reduced?0:t,this.scale)??false;
    this.view.draw(this.scene,view);this.sprites?.draw(this.scene,view,game,this.reduced?0:t);this.dirty=false;}
}
