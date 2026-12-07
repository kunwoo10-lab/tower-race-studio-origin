import {HELL_ZONES} from './hell-config.js';
import {buildHellPlatforms,updateHellMover} from './platforms/index.js';
import {buildHellHazards} from './hazards/index.js';

export const H = 6.4, EYE = 1.46, BODY = 1.65, R = .30, STEP = 1 / 120;
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const zones = [
  ['#55dcbb','#287d78','#cdfce5'], ['#ad97fa','#65599a','#eee5ff'],
  ['#66baf4','#386e9b','#d6f1ff'], ['#ffb659','#a76c44','#fff0c8']
];
export const choices = ['#64daca','#ff9d86','#b7a0f4'];

// Ten landings complete one circuit of the shaft. Each lap ends above its start.
const path = [[-6,1.6],[-6,-2.7],[-5.48,-7.05],[-1.25,-7.1],[2.93,-7.12]];
// Group by the lower edge of each floor. A 40-floor course therefore has four equal districts.
const patterns = [
  [
    ['step','step','step','speedBoost','step'],
    ['step','speedBoost','step','step','speedBoost']
  ], [
    ['step','moving','step','fade','step'],
    ['step','beatRed','step','beatBlue','moving'],
    ['lift','fade','step','beatRed','beatBlue']
  ], [
    ['ice','step','switch','bridge','conveyor'],
    ['conveyor','switch','bridge','ice','step']
  ], [
    ['step','piston','rotor','spinner','lowGravity'],
    ['lowGravity','rotor','step','updraft','spinner'],
    ['piston','step','spinner','rotor','updraft']
  ]
];
export const districts = ['초원 마을','구름 하늘','빙하 신전','우주 정상'];
export const mechanicTips = {
  jumpBoost:'솟음 발판! 노란 샛길에 착지하면 높이 튀어 올라요.',
  speedBoost:'번개 발판! 밟으면 3초 동안 더 빨리 달려요.',
  moving:'움직이는 발판! 가까워지는 순간에 건너세요.',
  lift:'오르내리는 발판! 높이가 맞을 때 건너세요.',
  fade:'사라지는 발판! 밟은 뒤 1초 안에 다음 발판으로 뛰세요.',
  beat:'리듬 발판! 깜빡이면 곧 사라져요. 반대 색이 켜질 때 건너세요.',
  switch:'스위치! 발자국을 밟으면 다음 다리가 7초 동안 열려요.',
  ice:'얼음길! 멈추고 싶은 곳보다 조금 일찍 손을 떼세요.',
  conveyor:'컨베이어! 화살표를 보고 밀리는 쪽을 조절하세요.',
  piston:'피스톤 벽! 벽이 들어간 순간에 건너세요.',
  rotor:'회전 발판! 몸이 돌아가는 방향을 보고 점프하세요.',
  spinner:'회전 막대! 다가오는 막대를 뛰어넘으세요.',
  updraft:'상승 기류! 바람 기둥 속에서 점프하면 더 오래 떠요.',
  lowGravity:'저중력! 천천히 내려오니 공중에서 방향을 조절하세요.',
  hellNarrow:'좁은 발판! 헬모드에서는 발판 폭이 줄어들어요. 끝선까지 정확히 뛰세요.',
  hellCollapse:'시간차 붕괴 발판! 착지 1.2초 뒤 사라지고 3초 후 복구돼요.',
  hellMoving:'왕복 이동 발판! 움직임 박자를 맞춰 뛰어오르세요.',
  hellLift:'승강 발판! 위아래 높이가 맞을 때 건너세요.',
  hellFake:'가짜 발판! 안내된 문양과 색을 보고 진짜 발판만 밟으세요.',
  hellIce:'헬 빙판 발판! 마찰력이 크게 줄어들어 미리 멈춰야 해요.',
  hellConveyor:'헬 컨베이어! 화살표 방향으로 강하게 밀리니 반대로 버티세요.',
  hellHidden:'은신 발판! 가까이 다가가면 테두리가 빛나며 윤곽이 보여요.'
};
export function makeFloor(floor, interval=3, challenge=false, count=9, hardBoost=0, hellConfig=null) {
  const base=floor*H, difficulty=clamp(floor/Math.max(1,count-1)+hardBoost,0,1.12);
  const bandFloor=hardBoost>0?Math.min(count-1,floor+2):floor;
  const band=hellConfig?hellConfig.band:Math.min(3,Math.floor(bandFloor*4/count));
  const local=hellConfig?Math.max(0,floor-band*5):Math.max(0,bandFloor-Math.ceil(band*count/4));
  const patternsHere=patterns[band];
  const pattern=patternsHere[local%patternsHere.length];
  const solids = [], pads = [], hazards = [], movers = [], exits = [];
  function box(kind, x, z, rise, width, depth, height, extra={}) {
    const y = base + rise;
    const b = {kind, floor, x, y, z, hx:width/2, hz:depth/2, height,
      homeX:x, homeY:y, homeZ:z, prevX:x, prevY:y, prevZ:z,
      hiddenAt:Infinity, backAt:-Infinity, ...extra};
    solids.push(b);
    return b;
  }
  const start = box('start',-6,6,0,4.48,3.90,.65);
  pads.push(start);
  let mainChain=null,hellFakeRule=null;
  if(hellConfig){
    const built=buildHellPlatforms({floor,base,count,hellConfig,path,box,start,pads,movers});
    mainChain=built.mainChain;
    hellFakeRule=built.hellFakeRule;
  }else{
    for (let i=0; i<path.length; i++) {
      const k = clamp((floor+i/7)/Math.max(1,count-1)+hardBoost,0,1.08);
      const kind=pattern[i], east=i>=3, sign=(floor+i)%2 ? 1 : -1;
      const offset=sign*k*[.55,1.03,.36,.93,.42][i];
      const along=sign*k*[.06,.27,.16,.23,.1][i];
      const x=path[i][0]+(east?along:offset), z=path[i][1]+(east?offset:along);
      let width=4.0-1.77*k, depth=3.15-1.12*k;
      if (kind==='beam') {width=2.15-.99*k;depth=3.55-.42*k;}
      if (kind==='spinner'||kind==='piston') {width=4.65;depth=4.05;}
      if (kind==='rotor') { width=3.05;depth=3.05; }
      if (kind==='ram'||kind==='bird') width=Math.max(2.8,width);
      if (i===4 && k>.42) {width*=.9;depth*=.92;}
      // Moving hazards leave a small waiting corner; the other jump surfaces are
      // four fifths of their original span in each direction.
      const scale=kind==='spinner'||kind==='piston'?.90:.86;
      const wScale=hellConfig?hellConfig.widthScale:1;
      const minPad=hellConfig?1.52:hardBoost>0?1.72:1.88;
      width=Math.max(minPad,width*scale*wScale);
      depth=Math.max(minPad,depth*scale*wScale);
      const top=box(kind,x,z,.53*(i+1)+sign*.12*k,east?depth:width,east?width:depth,.53,{
        index:i+1, east, range:k, sequence:i, difficulty:k
      });
      if (kind==='moving'||kind==='lift'||kind==='rotor') movers.push(top);
      if (kind==='conveyor') {
        const sign=(local%2===0 ? -1:1);
        top.beltX=east?sign:0;top.beltZ=east?0:-sign;
      }
      if (kind==='bridge') top.until=-Infinity;
      if (kind==='switch') top.activated=false;
      if (kind==='rotor') { top.rotating=true;top.angle=top.prevAngle=0; }
      if (['spinner','piston','updraft'].includes(kind)) hazards.push(top);
      pads.push(top);
    }
  }

  const extras=[];
  if (!hellConfig && band===0) {
    const host=pads[2];
    const boost=box('jumpBoost',host.x-host.hx-1.02,host.z,host.y-base+.03,1.85,2.0,.48,{next:pads[3]});
    extras.push(boost);
  }
  if(!hellConfig && (band===1||band===3)){
    const host=pads[3];
    const kind=band===1?'bird':'wind';
    const optional=box(kind,host.x-host.hx-1.75,host.z+.35,host.y-base,2.45,2.55,.5,
      {east:true,difficulty,index:3,range:difficulty,next:pads[4]});
    extras.push(optional);hazards.push(optional);
  }
  const trigger=pads.find(b=>b.kind==='switch'),bridge=pads.find(b=>b.kind==='bridge');
  if(trigger&&bridge)trigger.bridge=bridge;
  const plaza=box('plaza',7.12,-3.65,3.22,8.55,4.10,.66);
  pads.push(plaza);
  const answers=[2.85,0,-2.85].map((offset,option)=>box('answer',7.12+offset,1.32,3.75,2.12,2.46,.54,{option}));
  // These stones complete the physically traversable return leg to the next lap.
  exits.push(box('exit',7.12,5.91,4.43,7.12,2.36,.56,{gated:true}));
  exits.push(box('link',2.57,7.35,5.12,2.42-difficulty*.50,2.32-difficulty*.36,.5,{gated:true}));
  exits.push(box('link',-1.68,6.61,5.77,2.46-difficulty*.50,2.26-difficulty*.36,.5,{gated:true}));
  const gate=box('gate',7.12,4.46,7.12,7.9,.25,3.35);
  for (const side of [-1,1]) box('post',7.12+side*3.98,4.46,7.24,.20,.26,3.48);
  const rail=box('rail',start.x-start.hx+.10,6.29,.70,.19,2.38,.70);
  const flag=hellConfig?(!challenge&&Boolean(hellConfig.checkpoint)):(!challenge&&floor%interval===0);
  if(flag)box('flagpole',start.x-start.hx+.48,6.81,2.45,.14,.14,2.45);
  // The rim under floor one can catch a fall; the middle and the outside open into the void.
  if(floor===0){
    box('base',7.1,.0,-1.09,10,16,.8);
    box('base',-3.4,6.18,-1.09,11,4.2,.8);
    box('base',-6.1,-2.20,-1.09,4.20,12.57,.8);
  }
  for(const side of [-1,1]){
    box('girder',side*1.85,0,-1.80,.26,3.96,.32);
    box('girder',0,side*1.85,-1.80,3.44,.26,.32);
    for(const z of [-1.85,1.85])box('column',side*1.85,z,H-1.81,.33,.33,H);
  }
  // A shelf in the open shaft catches a fall every third lap. The first step
  // is within normal jumping range so it also provides a route back up.
  const catchPad=floor%3===0?box('catch',-2.84,1.68,.12,1.76,2.18,.48,{next:pads[1]}):null;
  const summit=floor===count-1?box('summit',-6,6,H,4.88,4.25,.65,{gated:true}):null;
  const hellHazards=hellConfig?buildHellHazards({floor,hellConfig,mainChain}):[];
  const zone=(hellConfig?HELL_ZONES:zones)[Math.min(3,hellConfig?band:Math.floor(4*floor/count))];
  const st={floor,solids,pads,start,plaza,answers,exits,gate,rail,summit,catchPad,zone,flag,hazards,hellHazards,movers,extras,band,hell:hellConfig,hellFakeRule,lowZone:pads.find(b=>b.kind==='lowGravity')||((!hellConfig&&band===3)?pads[5]:null),difficulty};
  if(mainChain){
    for(let i=0;i<mainChain.length-1;i++)mainChain[i].next=mainChain[i+1];
    mainChain[mainChain.length-1].next=plaza;
  }else{
    for(let i=0;i<pads.length-1;i++)pads[i].next=pads[i+1];
  }
  for(let i=0;i<exits.length-1;i++)exits[i].next=exits[i+1];
  exits[2].next={x:-6,z:6};
  for(const a of answers)a.next=exits[0];
  return st;
}

export function solidAt(b,time,solved) {
  if(b.kind==='hellBlocker')return false;
  if(b.kind==='bridge')return time<b.until;
  if(b.kind==='beatRed'||b.kind==='beatBlue')return beatPhase(b,time)<1;
  if(b.kind==='gate')return !solved.has(b.floor);
  if(b.gated&&!solved.has(b.floor))return false;
  return time<b.hiddenAt||time>=b.backAt;
}

function beatPhase(b,t){return (t/1.8+b.floor*.17+(b.kind==='beatBlue'?1:0))%2;}
export function beatState(b,t) {
  const phase=beatPhase(b,t);
  return {solid:phase<1, warning:phase>=.76&&phase<1};
}
const timedKinds=new Set(['beatRed','beatBlue','fade','bridge','hellCollapse','hellFake','hellHidden']);
export function isTimedPlatform(b) {
  return timedKinds.has(b.kind);
}
export function rotorAngle(b,t) { return t*.63+b.floor*.39; }
export function movePlatforms(st,time,previous=time) {
  for(const b of st.movers){
    if(b.kind==='rotor'){
      b.prevAngle=rotorAngle(b,previous);b.angle=rotorAngle(b,time);continue;
    }
    if(b.hellMover){
      updateHellMover(b,time,previous);continue;
    }
    const phase=st.floor*.79+b.index*.43;
    const speed=b.kind==='lift'?1.24:1.12+b.range*.63;
    const amp=b.kind==='lift'?.31+.16*b.range:.60+.46*b.range;
    const before=Math.sin(previous*speed+phase)*amp,now=Math.sin(time*speed+phase)*amp;
    if(b.kind==='lift'){b.prevY=b.homeY+before;b.y=b.homeY+now;}
    else if(b.east){b.prevZ=b.homeZ+before;b.z=b.homeZ+now;}
    else {b.prevX=b.homeX+before;b.x=b.homeX+now;}
  }
}

export function hazardState(b,t,out={}) {
  const k=b.difficulty;
  if(b.kind==='spinner'){
    out.angle=t*(1.20+.78*k)+b.floor*.69;
    out.length=.88*(1.55+.35*k);
  }else if(b.kind==='piston'){
    const phase=(t/3.6+b.floor*.19)%1;
    const ext=phase<.28?0:phase<.46?(phase-.28)/.18:phase<.62?1:Math.max(0,1-(phase-.62)/.30);
    out.offset=-2.28+2.66*ext;out.side=1;out.warning=phase>=.15&&phase<.28;out.active=ext>.02;out.extension=ext;
  }else if(b.kind==='ram'){
    const angle=t*(1.36+k*.38)+b.floor*.67;
    out.offset=Math.sin(angle)*2.45;out.side=Math.cos(angle)>=0?1:-1;
  }else{
    const period=b.kind==='bird'?4.8-.8*k:4.25-.55*k;
    const cycle=t/period+b.floor*.31,beat=cycle-Math.floor(cycle);
    out.side=(b.floor+Math.floor(cycle))%2===0?1:-1;
    out.warning=beat>=.20&&beat<.44;out.active=beat>=.44&&beat<.80;
    if(b.kind==='bird'){
      out.offset=((beat-.44)/.36-.5)*8.8*out.side;
      // The bird swoops over its own landing and climbs above adjacent waiting areas.
      out.lift=.78+3.1*clamp((Math.abs(out.offset)-.80)/1.55,0,1)+.07*Math.cos(beat*2*Math.PI);
    }else out.force=out.active?(8.6+5.2*k)*out.side:0;
  }
  return out;
}

function localOffset(b,x,z,angle=b.angle||0){
  const c=Math.cos(angle),s=Math.sin(angle);
  return [x*c+z*s,-x*s+z*c];
}
export function onBox(b,x,z,r=R*.82) {
  if(b.rotating){const [lx,lz]=localOffset(b,x-b.x,z-b.z);return Math.hypot(Math.max(0,Math.abs(lx)-b.hx),Math.max(0,Math.abs(lz)-b.hz))<=r;}
  const dx=Math.max(0,Math.abs(x-b.x)-b.hx),dz=Math.max(0,Math.abs(z-b.z)-b.hz);
  return dx*dx+dz*dz<=r*r;
}

// Return the time of first contact within a fixed step. Sampling both poses also
// catches a fast fall onto a platform that has moved away by the end of the step.
export function topContact(b,from,to,r=R*.82) {
  const before=from.y-b.prevY,after=to.y-b.y,den=before-after;
  if(before<-.0001||after>.0001||den<=0)return Infinity;
  const a=clamp(before/den,0,1);
  let x=from.x-b.prevX+a*(to.x-from.x-b.x+b.prevX);
  let z=from.z-b.prevZ+a*(to.z-from.z-b.z+b.prevZ);
  if(b.rotating)[x,z]=localOffset(b,x,z,b.prevAngle+(b.angle-b.prevAngle)*a);
  const dx=Math.max(0,Math.abs(x)-b.hx),dz=Math.max(0,Math.abs(z)-b.hz);
  return dx*dx+dz*dz<= r*r?a:Infinity;
}

// Sweep one horizontal movement axis against a rotating platform's actual orientation.
export function rotatingWallFraction(b,p,dx,dz) {
  const [x,z]=localOffset(b,p.x-b.x,p.z-b.z),[vx,vz]=localOffset(b,dx,dz);
  let entry=0,exit=1;
  for(const [start,delta,extent] of [[x,vx,b.hx+R],[z,vz,b.hz+R]]){
    if(Math.abs(delta)<1e-8){if(Math.abs(start)>=extent)return 1;continue;}
    const a=(-extent-start)/delta,c=(extent-start)/delta;
    entry=Math.max(entry,Math.min(a,c));exit=Math.min(exit,Math.max(a,c));
    if(exit<=entry)return 1;
  }
  return entry>0?Math.max(0,entry-1e-5):1;
}

// Test a short camera boom against padded axis-aligned solids.
export function rayBox(b,eye,dx,dy,dz,limit) {
  const margin=.16;
  let startX=eye.x-b.x,startZ=eye.z-b.z;
  if(b.rotating){
    [startX,startZ]=localOffset(b,startX,startZ);
    [dx,dz]=localOffset(b,dx,dz);
  }
  let low=0,high=limit;
  for(const [start,dir,min,max] of [
    [startX,dx,-b.hx-margin,b.hx+margin],
    [eye.y,dy,b.y-b.height-margin,b.y+margin],
    [startZ,dz,-b.hz-margin,b.hz+margin]]){
    if(Math.abs(dir)<1e-7){if(start<min||start>max)return limit;continue;}
    let a=(min-start)/dir,other=(max-start)/dir;
    if(a>other)[a,other]=[other,a];
    low=Math.max(low,a);high=Math.min(high,other);
    if(high<low)return limit;
  }
  return Math.min(limit,Math.max(0,low-.025));
}
export function nearFloors(f,n){
  const lo=Math.max(0,f-5),hi=Math.min(n-1,f+5);
  return Array.from({length:hi-lo+1},(_,i)=>lo+i);
}
