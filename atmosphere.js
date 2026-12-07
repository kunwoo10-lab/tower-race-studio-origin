import {H, clamp} from './world.js';

export const LAYERS = ['대류권', '성층권', '중간권', '열권', '외기권'];
const boundaries = [.215, .435, .63, .875];
const skies = ['tropo', 'strato', 'meso', 'thermo', 'exo'];
const haze = [[.72,.85,.85],[.68,.82,.88],[.33,.48,.63],[.16,.27,.43],[.12,.22,.37]];
const hellHaze = [[.74,.36,.32],[.46,.22,.34],[.22,.14,.28],[.14,.09,.19]];
const hellSkyStops = [
  [[44,16,26],[116,38,48],[207,92,66]],
  [[27,14,36],[74,29,53],[142,51,56]],
  [[10,8,20],[36,17,37],[88,28,36]]
];
const lerpColor = (a,b,t) => `rgb(${Math.round(a[0]+(b[0]-a[0])*t)},${Math.round(a[1]+(b[1]-a[1])*t)},${Math.round(a[2]+(b[2]-a[2])*t)})`;
const fallback = ['#9dd9e8','#537da1','#263b62','#12172d','#0a1329'];
const TAU = 2*Math.PI;
const smooth = x => {const a=clamp(x,0,1);return a*a*(3-2*a);};

export function altitudeProgress(y, floors) {
  return clamp(y / (Math.max(1,floors)*H),0,1);
}

export function layerFor(progress, previous=-1, grounded=false) {
  let index=0;
  for(const edge of boundaries)if(progress>=edge)index++;
  if(previous<0||previous===index)return index;
  // A jump near a boundary need not toggle the HUD for each change of direction.
  const margin=grounded?.007:.024;
  if(index===previous+1&&progress<boundaries[previous]+margin)return previous;
  if(index===previous-1&&progress>boundaries[index]-margin)return previous;
  return index;
}

export function skyBlend(progress) {
  const half=.047;
  for(let i=0;i<boundaries.length;i++){
    const t=(progress-boundaries[i]+half)/(2*half);
    if(t<=0)return [i,i,0];
    if(t<1)return [i,i+1,smooth(t)];
  }
  return [4,4,0];
}

const clouds = [
  {x:-16,z:-31,h:.066,size:13},{x:14,z:-38,h:.115,size:17},{x:-36,z:10,h:.125,size:20},
  {x:30,z:17,h:.17,size:17},{x:8,z:-26,h:.176,size:9},{x:-30,z:-48,h:.20,size:17},
  {x:42,z:-36,h:.10,size:13}
];

export class Atmosphere {
  constructor(canvas) {
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d',{alpha:false});
    this.images={};
    const files=[...skies,'jet','balloon','meteor','station','cloud','rain','aurora'];
    this.ready=typeof Image==='undefined'?Promise.resolve([]):Promise.all(files.map(name=>new Promise(resolve=>{
      const im=new Image();
      im.onload=()=>{this.images[name]=im;this.revision++;resolve();};
      im.onerror=()=>resolve();
      im.src=new URL('./assets/'+name+'.png',import.meta.url).href;
    })));
    this.revision=0;
  }
  resize(w,h) {
    const s=Math.min(1,Math.sqrt(640*400/(w*h)));
    const width=Math.max(2,Math.round(w*s)),height=Math.max(2,Math.round(h*s));
    if(this.canvas.width!==width||this.canvas.height!==height){
      this.canvas.width=width;this.canvas.height=height;this.last=null;
    }
    if(this.ctx)this.ctx.imageSmoothingEnabled=false;
  }
  panorama(image, eye, fov, aspect, ox, oy) {
    const ctx=this.ctx,W=this.canvas.width,Y=this.canvas.height;
    const vf=fov*Math.PI/180,hf=2*Math.atan(Math.tan(vf/2)*aspect);
    const sw=image.width*hf/TAU,sh=image.height*vf/Math.PI;
    const srcX=((eye.yaw/TAU+.50)*image.width-sw*(1+ox)/2)%image.width;
    const start=(srcX+image.width)%image.width;
    const sy=image.height*(.5-eye.pitch/Math.PI)-(1-oy)*sh/2;
    const top=Math.max(0,sy),bottom=Math.min(image.height,sy+sh);
    // Fill the small polar caps when the camera is looking nearly straight up or down.
    const spans=[[start,Math.min(sw,image.width-start)]];
    if(spans[0][1]<sw)spans.push([0,sw-spans[0][1]]);
    let left=0;
    for(const [x,width] of spans){
      const dw=width*W/sw;
      if(sy<0)ctx.drawImage(image,x,0,width,1,left,0,dw+1,-sy*Y/sh+1);
      if(bottom>top)ctx.drawImage(image,x,top,width,bottom-top,left,(top-sy)*Y/sh,dw+1,(bottom-top)*Y/sh+1);
      if(sy+sh>image.height)ctx.drawImage(image,x,image.height-1,width,1,left,(bottom-sy)*Y/sh,dw+1,Y);
      left+=dw;
    }
  }
  sprite(name,x,y,z,size,view,opacity=1,flip=false) {
    const im=this.images[name];
    if(!im||opacity<.015)return;
    const m=view.matrix,w=this.canvas.width,h=this.canvas.height;
    const depth=m[3]*x+m[7]*y+m[11]*z+m[15];
    if(depth<2)return;
    const px=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/depth)*w/2;
    const py=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/depth)*h/2;
    const dw=size*h/(2*Math.tan(view.fov*Math.PI/360)*depth),dh=dw*im.height/im.width;
    if(px+dw/2<0||px-dw/2>w||py+dh/2<0||py-dh/2>h)return;
    const c=this.ctx;c.globalAlpha=opacity;
    if(flip){c.save();c.translate(px,py);c.scale(-1,1);c.drawImage(im,-dw/2,-dh/2,dw,dh);c.restore();}
    else c.drawImage(im,px-dw/2,py-dh/2,dw,dh);
    c.globalAlpha=1;
  }
  draw(view,time,density=1) {
    if(!this.ctx)return false;
    const {eye,fov,aspect,ox,oy,progress,towerHeight}=view;
    const theme=view.theme==='hell'?'hell':'default';
    const frame=Math.floor(time*(density<.8?9:15));
    const key=[theme,eye.x,eye.y,eye.z,eye.yaw,eye.pitch,fov,ox,oy,progress,towerHeight,frame,this.revision,density];
    if(theme==='hell'){
      const seg=clamp(progress,0,1)*(hellHaze.length-1),hzLo=Math.min(hellHaze.length-2,Math.floor(seg)),hzBlend=seg-hzLo;
      view.horizon=hellHaze[hzLo].map((v,i)=>v+(hellHaze[hzLo+1][i]-v)*hzBlend);
      if(this.last&&key.every((v,i)=>v===this.last[i]))return true;
      this.last=key;
      const c=this.ctx,W=this.canvas.width,Y=this.canvas.height;
      const bandSeg=clamp(progress,0,1)*(hellSkyStops.length-1),sLo=Math.min(hellSkyStops.length-2,Math.floor(bandSeg)),sBlend=bandSeg-sLo;
      const g=c.createLinearGradient(0,0,0,Y);
      g.addColorStop(0,lerpColor(hellSkyStops[sLo][0],hellSkyStops[sLo+1][0],sBlend));
      g.addColorStop(.52,lerpColor(hellSkyStops[sLo][1],hellSkyStops[sLo+1][1],sBlend));
      g.addColorStop(1,lerpColor(hellSkyStops[sLo][2],hellSkyStops[sLo+1][2],sBlend));
      c.globalAlpha=1;
      c.fillStyle=g;
      c.fillRect(0,0,W,Y);
      const t=frame/(density<.8?9:15);
      const count=density<.8?18:28;
      for(let i=0;i<count;i++){
        const x=Math.round(((i*97+(eye.yaw*52))%W+W)%W);
        const y=Math.round((((i*53-(t*(8+i%5)))%Y)+Y)%Y);
        c.fillStyle=i%3===0?'rgba(255,196,140,.45)':'rgba(255,112,84,.32)';
        c.fillRect(x,y,i%4===0?2:1,i%4===0?2:1);
      }
      return true;
    }
    const [lo,hi,blend]=skyBlend(progress);
    view.horizon=haze[lo].map((v,i)=>v+(haze[hi][i]-v)*blend);
    // Distant animations update in inexpensive steps. Camera input always gets a fresh projection.
    if(this.last&&key.every((v,i)=>v===this.last[i]))return true;
    this.last=key;
    const c=this.ctx,W=this.canvas.width,Y=this.canvas.height;
    c.globalAlpha=1;
    if(this.images[skies[lo]])this.panorama(this.images[skies[lo]],eye,fov,aspect,ox,oy);
    else{c.fillStyle=fallback[lo];c.fillRect(0,0,W,Y);}
    if(hi!==lo&&this.images[skies[hi]]){
      c.globalAlpha=blend;this.panorama(this.images[skies[hi]],eye,fov,aspect,ox,oy);c.globalAlpha=1;
    }
    const t=frame/(density<.8?9:15),at=h=>towerHeight*h;
    if(progress<.61){
      const alpha=1-smooth((progress-.40)/.21);
      this.sprite('rain',36,at(.12)+1,-53,24,view,alpha*.82);
      for(let i=0;i<(density<.8?4:clouds.length);i++){
        const b=clouds[i];
        this.sprite('cloud',b.x+Math.sin(t*.035+i)*1.3,at(b.h),b.z,b.size,view,alpha);
      }
      const angle=t*.062+.2;
      this.sprite('jet',12+25*Math.sin(angle),at(.225)+1.6,-39-2*Math.cos(angle),17,view,alpha,Math.cos(angle)<0);
    }
    if(progress>.14&&progress<.64){
      const alpha=smooth((progress-.14)/.09)*(1-smooth((progress-.47)/.17));
      this.sprite('balloon',-17,at(.37)+2+Math.sin(t*.12)*.35,-37,3.9,view,alpha);
    }
    if(progress>.40&&progress<.70){
      const elapsed=(t+1.1)%9;
      if(elapsed<1.8)this.sprite('meteor',23+elapsed*7,at(.63)+10-elapsed*3,-58,10,view,
        smooth(elapsed/.22)*(1-smooth((elapsed-1.05)/.75))*smooth((progress-.40)/.09));
    }
    if(progress>.56){
      const glow=smooth((progress-.56)/.13)*(1-smooth((progress-.88)/.12));
      this.sprite('aurora',-19+Math.sin(t*.07)*1.4,at(progress)+2.8+Math.sin(t*.1)*.5,-75,45,view,glow*(.64+.13*Math.sin(t*.15)));
      const phase=t*.046;
      this.sprite('station',27*Math.sin(phase+1.15),at(.805)+4,-65+3*Math.cos(phase),10,view,smooth((progress-.57)/.16));
    }
    return true;
  }
}
