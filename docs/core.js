import {H,EYE,BODY,R,STEP,clamp,makeFloor,movePlatforms,solidAt,onBox,topContact,hazardState,rayBox,rotatingWallFraction} from './world.js';

import {jumpPose} from './jump-motion.js';
import {canPlayEmoteAt,ceremonyPose,getCeremony} from './ceremonies.js';

const SPEED=5.9,JUMP=7.95,GRAVITY=20.5,COYOTE=.14,BUFFER=.14,EPS=.0001;
const nonShadowKinds=new Set(['gate','rail','post','girder','column','flagpole']);
export const DOUBLE_JUMP_COOLDOWN=6,GRIP_DURATION=5,GRIP_COOLDOWN=10,SHIELD_COOLDOWN=60;
const approach=(current,goal,delta)=>current+clamp(goal-current,-delta,delta);

export class TowerCore {
  constructor(course,{mode='normal',cameraMode='first',fov=75,distance=3.55,character=0}={},event=()=>{}){
    this.course=course;this.mode=mode;this.event=event;
    this.character=character;this.hintStock=1;this.eliminated=new Map();
    this.doubleJumpReadyAt=0;this.gripUntil=0;this.gripReadyAt=0;this.shieldReadyAt=0;this.speedUntil=0;this.seenTips=new Set();
    const n=course.questions.length;
    this.stages=Array.from({length:n},(_,f)=>makeFloor(f,course.checkpointEvery,mode==='challenge',n));
    this.solved=new Set();this.visited=new Set();
    this.checkpoint=this.wrong=this.falls=this.elapsed=this.worldTime=this.accumulator=0;
    this.sceneVersion=0;this.hazardSample={};this.contacts=[];this.windowLow=this.windowHigh=-1;
    this.sweepEnd={x:0,y:0,z:0};this.emote=null;this.setView({cameraMode,fov,distance});
    this.spawnAt(0);this.status='ready';
  }
  get stage(){return this.stages[this.floor];}
  get question(){return this.course.questions[this.floor];}
  get visibleFloor(){return clamp(Math.floor((this.player.y+.08)/H),0,this.stages.length-1);}
  get canAnswer(){
    return this.status==='playing'&&this.solved.size===this.floor&&this.visited.has(this.floor)&&this.player.support===this.stage.plaza;
  }
  get gripActive(){return this.character===1&&this.worldTime<this.gripUntil;}
  get doubleJumpCooldown(){return Math.max(0,this.doubleJumpReadyAt-this.worldTime);}
  get gripRemaining(){return this.gripActive?Math.max(0,this.gripUntil-this.worldTime):0;}
  get gripCooldown(){return this.gripActive?0:Math.max(0,this.gripReadyAt-this.worldTime);}
  start(time=performance.now()){this.clock=time;this.status='playing';this.event('floor',{floor:this.floor});}
  spawnAt(floor){
    const b=this.stages[floor].start;
    this.floor=floor;this.player={x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:0,yaw:0,pitch:-.24,grounded:true,support:b};
    this.jumpedAt=this.landedAt=-Infinity;this.landingSpeed=0;
    this.previous={x:b.x,y:b.y,z:b.z};this.buffer=0;this.edge=COYOTE;this.kickX=this.kickZ=0;
    if(this.gripUntil>this.worldTime)this.gripReadyAt=this.worldTime+GRIP_COOLDOWN;
    this.airCharge=true;this.gripUntil=0;this.lastSafe=b;this.priorSafe=b;this.departure=b;this.speedUntil=0;this.shieldAnchor=null;
    this.hitAfter=0;this.leaveHeight=b.y;this.questionVisible=false;this.emote=null;
    this.windowLow=this.windowHigh=-1;this.refreshContacts(b.y,b.y+BODY);
  }
  respawn(reason='fall'){
    if(this.status!=='playing'||(reason==='flag'&&this.mode==='challenge'))return;
    if(reason==='fall')this.falls++;
    this.hideQuestion();this.spawnAt(this.mode==='challenge'?0:this.checkpoint);
    this.event('floor',{floor:this.floor});this.event('fall',{reason,floor:this.floor});
  }
  setView({cameraMode=this.cameraMode,fov=this.fov,distance=this.distance}={}){
    this.cameraMode=cameraMode==='third'?'third':'first';
    this.fov=clamp(Number(fov)||75,60,88);this.distance=clamp(Number(distance)||3.55,2.2,4.8);
  }
  canEmote(){
    return canPlayEmoteAt(this)&&(this.status==='won'||!this.questionVisible);
  }
  startEmote(id){
    if(!this.canEmote())return false;
    const c=getCeremony(id),keep=this.emote;
    this.emote={
      id:c.id,
      elapsed:0,
      orbitYaw:keep?keep.orbitYaw:(this.player.yaw+Math.PI)%(Math.PI*2),
      orbitPitch:keep?keep.orbitPitch:-.15,
      zoom:keep?1:0
    };
    if(this.status==='playing'){this.player.vx=this.player.vz=0;}
    this.event('emote-start',{id:c.id});
    return true;
  }
  stopEmote(){
    if(!this.emote)return false;
    this.emote=null;
    this.event('emote-stop');
    return true;
  }
  tickEmote(dt){
    if(!this.emote||!Number.isFinite(dt)||dt<=0)return;
    this.emote.elapsed+=dt;
    this.emote.zoom=Math.min(1,this.emote.zoom+dt*4);
  }
  shadowFor(foot){
    const lo=Math.max(0,this.firstPossibleFloor(foot.y-12)),hi=this.lastPossibleFloor(foot.y+.1);
    let best=null;
    for(let f=hi;f>=lo;f--){
      for(const b of this.stages[f].solids){
        if(nonShadowKinds.has(b.kind)||b.y>foot.y+.06)continue;
        if(best&&b.y<=best.y)continue;
        if(!solidAt(b,this.worldTime,this.solved)||!onBox(b,foot.x,foot.z,R*.82))continue;
        best=b;
      }
    }
    if(!best)return null;
    const x=best.rotating||best.hx<=.18?foot.x:clamp(foot.x,best.x-best.hx+.16,best.x+best.hx-.16);
    const z=best.rotating||best.hz<=.18?foot.z:clamp(foot.z,best.z-best.hz+.16,best.z+best.hz-.16);
    return {x,y:best.y,z,height:Math.max(0,foot.y-best.y),floor:best.floor};
  }
  get camera(){return this.cameraFor(false);}
  cameraFor(reducedMotion){
    const p=this.player,q=this.previous,a=clamp(this.accumulator/STEP,0,1);
    const foot={x:q.x+(p.x-q.x)*a,y:q.y+(p.y-q.y)*a,z:q.z+(p.z-q.z)*a};
    const pose=jumpPose(this);
    const eye={x:foot.x,y:foot.y+EYE,z:foot.z,yaw:p.yaw,pitch:p.pitch,foot,pose,ceremony:null,shadow:null,showAvatar:false,showHands:false,fovLift:0};
    if(this.emote){
      const t=clamp(this.emote.zoom,0,1),eased=t*(2-t);
      const d=1.15+(Math.max(3.0,this.distance)-1.15)*eased;
      eye.y=foot.y+1.15;
      eye.yaw=this.emote.orbitYaw;
      eye.pitch=clamp(this.emote.orbitPitch,-1.15,.55);
      const c=Math.cos(eye.pitch);
      let dx=-Math.sin(eye.yaw)*c*d,dy=-Math.sin(eye.pitch)*d+.16,dz=Math.cos(eye.yaw)*c*d;
      let reach=Math.hypot(dx,dy,dz);dx/=reach;dy/=reach;dz/=reach;
      const endX=eye.x+dx*reach,endY=eye.y+dy*reach,endZ=eye.z+dz*reach;
      const minX=Math.min(eye.x,endX)-.17,maxX=Math.max(eye.x,endX)+.17;
      const minZ=Math.min(eye.z,endZ)-.17,maxZ=Math.max(eye.z,endZ)+.17;
      const lo=this.firstPossibleFloor(Math.min(eye.y,endY)-.25);
      const hi=this.lastPossibleFloor(Math.max(eye.y,endY)+.25);
      for(let f=lo;f<=hi;f++)for(const b of this.stages[f].solids){
        const rx=b.rotating?Math.hypot(b.hx,b.hz):b.hx,rz=b.rotating?rx:b.hz;
        if(b.x+rx<minX||b.x-rx>maxX||b.z+rz<minZ||b.z-rz>maxZ)continue;
        if(solidAt(b,this.worldTime,this.solved))reach=rayBox(b,eye,dx,dy,dz,reach);
      }
      eye.x+=dx*reach;eye.y+=dy*reach;eye.z+=dz*reach;
      eye.showAvatar=reach>.75;
      eye.ceremony=ceremonyPose(this.emote.id,reducedMotion?1.15:this.emote.elapsed);
      if(eye.showAvatar)eye.shadow=this.shadowFor({x:foot.x,y:foot.y+(eye.ceremony?.jumpY||0),z:foot.z});
      return eye;
    }
    if(this.cameraMode==='first'){
      if(!reducedMotion){
        eye.y+=.035*pose.lift-.078*pose.compression;
        eye.fovLift=1.45*pose.lift+.55*pose.tuck;
        eye.showHands=pose.lift+pose.tuck+pose.brace+pose.compression>.005;
      }
      return eye;
    }
    eye.y=foot.y+1.57;
    eye.pitch=clamp(p.pitch-.14,-1.39,.91);
    // A single swept boom includes the lateral offset so walls cannot hide the avatar.
    const c=Math.cos(eye.pitch),d=this.distance,side=.79;
    let dx=-Math.sin(p.yaw)*c*d+Math.cos(p.yaw)*side,dy=-Math.sin(eye.pitch)*d+.18,dz=Math.cos(p.yaw)*c*d+Math.sin(p.yaw)*side;
    let reach=Math.hypot(dx,dy,dz);dx/=reach;dy/=reach;dz/=reach;
    const endY=eye.y+dy*reach;
    const endX=eye.x+dx*reach,endZ=eye.z+dz*reach;
    const minX=Math.min(eye.x,endX)-.17,maxX=Math.max(eye.x,endX)+.17;
    const minZ=Math.min(eye.z,endZ)-.17,maxZ=Math.max(eye.z,endZ)+.17;
    const lo=this.firstPossibleFloor(Math.min(eye.y,endY)-.25);
    const hi=this.lastPossibleFloor(Math.max(eye.y,endY)+.25);
    for(let f=lo;f<=hi;f++)for(const b of this.stages[f].solids){
      const rx=b.rotating?Math.hypot(b.hx,b.hz):b.hx,rz=b.rotating?rx:b.hz;
      if(b.x+rx<minX||b.x-rx>maxX||b.z+rz<minZ||b.z-rz>maxZ)continue;
      if(solidAt(b,this.worldTime,this.solved))reach=rayBox(b,eye,dx,dy,dz,reach);
    }
    eye.x+=dx*reach;eye.y+=dy*reach;eye.z+=dz*reach;eye.showAvatar=reach>.90;
    if(eye.showAvatar)eye.shadow=this.shadowFor(foot);
    return eye;
  }
  look(dx,dy){
    if(this.status!=='playing'&&this.status!=='won')return;
    if(this.emote){
      this.emote.orbitYaw=(this.emote.orbitYaw+dx)%(Math.PI*2);
      this.emote.orbitPitch=clamp(this.emote.orbitPitch-dy,-1.15,.55);
      return;
    }
    const p=this.player;p.yaw=(p.yaw+dx)%(Math.PI*2);p.pitch=clamp(p.pitch-dy,-1.44,1.30);
  }
  jump(){
    if(this.status!=='playing')return false;
    this.stopEmote();
    if(this.character===0&&!this.player.grounded&&this.edge<=0&&this.airCharge&&
       this.worldTime>=this.doubleJumpReadyAt&&
       (this.player.vy>=0||!this.nearLanding(BUFFER)))return this.doubleJump();
    this.buffer=BUFFER;return true;
  }
  nearLanding(seconds){
    const p=this.player,reach=-p.vy*seconds+GRAVITY*seconds*seconds*.5;
    return this.contacts.some(b=>b.y<=p.y+.002&&p.y-b.y<=reach&&solidAt(b,this.worldTime,this.solved)&&onBox(b,p.x,p.z));
  }
  doubleJump(){
    const p=this.player;
    if(this.status!=='playing'||this.character!==0||p.grounded||!this.airCharge||this.worldTime<this.doubleJumpReadyAt)return false;
    this.airCharge=false;this.doubleJumpReadyAt=this.worldTime+DOUBLE_JUMP_COOLDOWN;this.edge=this.buffer=0;p.vy=JUMP*.93;
    this.jumpedAt=this.worldTime;this.event('double-jump');return true;
  }
  activateGrip(){
    if(this.status!=='playing'||this.character!==1||this.gripActive||this.worldTime<this.gripReadyAt)return false;
    this.gripUntil=this.worldTime+GRIP_DURATION;this.gripReadyAt=this.gripUntil+GRIP_COOLDOWN;
    this.event('grip-start',{duration:GRIP_DURATION});return true;
  }
  useAbility(){
    if(this.character===0)return this.doubleJump();
    if(this.character===1)return this.activateGrip();
    if(this.character!==2||!this.canAnswer||this.hintStock<1||this.eliminated.has(this.floor))return false;
    const wrong=[0,1,2].filter(i=>i!==this.question.answer);
    const index=wrong[this.floor%2];this.eliminated.set(this.floor,index);
    this.stage.answers[index].eliminated=true;this.sceneVersion++;
    this.hintStock=0;this.event('hint',{index});return true;
  }
  useShield(){
    const b=this.shieldAnchor;
    if(this.character!==2||!b||this.worldTime<this.shieldReadyAt||!solidAt(b,this.worldTime,this.solved))return false;
    this.shieldReadyAt=this.worldTime+SHIELD_COOLDOWN;this.falls++;this.hideQuestion();
    this.relocate(b);this.event('shield');return true;
  }
  relocate(b){
    const p=this.player;
    Object.assign(p,{x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:0});
    Object.assign(this.previous,{x:b.x,y:b.y,z:b.z});
    this.kickX=this.kickZ=this.buffer=0;this.leaveHeight=b.y;
    this.refreshContacts(b.y,b.y+BODY);this.land(b);
  }
  tip(kind){
    const key=kind==='beatRed'||kind==='beatBlue'?'beat':kind==='bridge'?'switch':kind;
    if(this.seenTips.has(key))return;
    this.seenTips.add(key);this.event('mechanic-tip',{kind:key});
  }
  leaveSupport(grace){
    const p=this.player;
    this.stopEmote();
    this.departure=p.support||this.departure;this.shieldAnchor=this.departure;
    this.leaveHeight=p.y;p.grounded=false;p.support=null;this.edge=grace;
  }
  beginJump(){
    this.leaveSupport(0);this.player.vy=JUMP;this.buffer=0;
    this.jumpedAt=this.worldTime;
    this.event('jump');
  }
  hideQuestion(){
    if(this.questionVisible)this.event('question-hide');
    this.questionVisible=false;
  }
  answer(option){
    if(!this.canAnswer||!Number.isInteger(option)||option<0||option>2||this.eliminated.get(this.floor)===option)return false;
    this.resolve(option);return true;
  }
  resolve(selected){
    const data={question:this.question,selected,floor:this.floor};
    if(this.eliminated.get(this.floor)===selected)return;
    this.stopEmote();
    this.hideQuestion();
    if(selected===data.question.answer){
      this.solved.add(this.floor);
      for(const a of this.stage.answers){
        if(a.option!==data.question.answer){a.hiddenAt=-Infinity;a.backAt=Infinity;}
      }
      this.sceneVersion++;
      if(this.character===2&&this.solved.size%5===0)this.hintStock=1;
      this.event('correct',data);
    }else{
      this.wrong++;this.sceneVersion++;
      const support=this.player.support;
      support.hiddenAt=this.worldTime;support.backAt=this.worldTime+2.35;
      this.leaveSupport(0);this.shieldAnchor=this.priorSafe||this.stage.start;this.buffer=0;
      this.event('wrong',data);
    }
  }
  land(b){
    const p=this.player;
    if(!p.grounded){
      this.landedAt=this.worldTime;
      this.landingSpeed=Math.max(0,-p.vy+(b.y-b.prevY)/STEP);
    }
    if(this.leaveHeight-b.y>H*.55)this.falls++;
    this.airCharge=true;this.shieldAnchor=null;
    p.y=b.y;p.vy=0;p.grounded=true;p.support=b;this.edge=COYOTE;this.leaveHeight=b.y;
    if(b.floor!==this.floor){
      this.hideQuestion();this.floor=b.floor;
      this.event('floor',{floor:this.floor});
    }
    const st=this.stage;
    if(this.lastSafe!==b&&b.kind!=='jumpBoost'){
      this.priorSafe=this.lastSafe;this.lastSafe=b;
    }
    if(b.next)this.tip(b.next.kind);
    if(st.band===0&&b.index===1)this.tip('jumpBoost');
    if(b.kind)this.tip(b.kind);
    if(b.kind==='speedBoost'){this.speedUntil=this.worldTime+3;this.tip(b.kind);}
    if(b.kind==='jumpBoost'){this.tip(b.kind);this.leaveSupport(0);p.vy=JUMP*1.28;this.jumpedAt=this.worldTime;this.buffer=0;this.event('jump');return;}
    if(b.kind==='switch'&&b.bridge){b.bridge.until=this.worldTime+7;b.activated=true;this.sceneVersion++;this.tip('switch');}
    if(b===st.start&&st.flag&&this.floor<=this.solved.size&&this.floor>this.checkpoint){
      this.checkpoint=this.floor;this.event('checkpoint',{floor:this.floor});
    }
    if(b.kind==='summit'&&this.solved.size===this.stages.length){
      this.status='won';this.event('finish',this.stats());return;
    }
    if((b.kind==='crumble'||b.kind==='fade')&&(!Number.isFinite(b.hiddenAt)||this.worldTime>=b.backAt)){
      this.sceneVersion++;b.hiddenAt=this.worldTime+(b.kind==='fade'?1:.98-.22*b.range);b.backAt=b.hiddenAt+(b.kind==='fade'?3:2.6);
    }
    if(this.floor!==this.solved.size)return;
    if(b===st.plaza){
      this.visited.add(this.floor);
      if(!this.questionVisible){this.questionVisible=true;this.event('question',{question:this.question,floor:this.floor});}
    }else if(b.kind==='answer'&&this.visited.has(this.floor))this.resolve(b.option);
  }
  pause(){if(this.status!=='playing')return false;this.status='paused';this.buffer=0;return true;}
  resume(time=performance.now()){if(this.status==='paused'){this.clock=time;this.status='playing';}}
  stats(){return {elapsed:this.elapsed,correct:this.solved.size,total:this.stages.length,wrong:this.wrong,falls:this.falls,mode:this.mode};}
  firstPossibleFloor(y){return clamp(Math.ceil((y-H-1)/H),0,this.stages.length-1);}
  lastPossibleFloor(y){return clamp(Math.floor((y+2.3)/H),0,this.stages.length-1);}
  refreshContacts(low,high){
    const lo=this.firstPossibleFloor(low),hi=this.lastPossibleFloor(high);
    if(lo===this.windowLow&&hi===this.windowHigh)return;
    this.windowLow=lo;this.windowHigh=hi;this.contacts.length=0;
    for(let f=lo;f<=hi;f++)this.contacts.push(...this.stages[f].solids);
  }
  axis(key,delta){
    if(!delta)return;
    const p=this.player,from=p[key],other=key==='x'?'z':'x',h=key==='x'?'hx':'hz',oh=key==='x'?'hz':'hx';
    let next=from+delta;
    for(const b of this.contacts){
      if(!solidAt(b,this.worldTime,this.solved)||p.y>=b.y-EPS||p.y+BODY<=b.y-b.height+EPS)continue;
      if(b.rotating){
        const fraction=rotatingWallFraction(b,p,key==='x'?delta:0,key==='z'?delta:0);
        const stop=from+delta*fraction;next=delta>0?Math.min(next,stop):Math.max(next,stop);continue;
      }
      if(Math.abs(p[other]-b[other])>=b[oh]+R-EPS)continue;
      const lo=b[key]-b[h]-R,hi=b[key]+b[h]+R;
      if(delta>0&&from<=lo+EPS&&next>lo)next=Math.min(next,lo);
      else if(delta<0&&from>=hi-EPS&&next<hi)next=Math.max(next,hi);
    }
    p[key]=next;
    if(Math.abs(next-from-delta)>EPS){
      if(key==='x'){p.vx=0;this.kickX=0;}else{p.vz=0;this.kickZ=0;}
    }
  }
  vertical(dt){
    const p=this.player,from=this.previous,end=this.sweepEnd;
    p.vy=Math.max(-47,p.vy-(this.spaceGravity?GRAVITY*.66:GRAVITY)*dt);
    end.x=p.x;end.y=p.y+p.vy*dt;end.z=p.z;
    let earliest=Infinity,landing=null,ceiling=end.y;
    for(const b of this.contacts){
      if(!solidAt(b,this.worldTime,this.solved))continue;
      const a=topContact(b,from,end,this.gripActive?R*.82+.15:R*.82);
      if(a<earliest){earliest=a;landing=b;}
      const previousBottom=b.prevY-b.height,bottom=b.y-b.height;
      if(end.y+BODY>=bottom&&from.y+BODY<=previousBottom+EPS&&end.y>from.y&&onBox(b,p.x,p.z))
        ceiling=Math.min(ceiling,bottom-BODY-EPS);
    }
    if(landing){
      // Carry only the part of a mover's step after the instant of contact.
      p.x+=(landing.x-landing.prevX)*(1-earliest);p.z+=(landing.z-landing.prevZ)*(1-earliest);
      if(this.gripActive&&!onBox(landing,p.x,p.z)){
        const a=landing.angle||0,c=Math.cos(a),s=Math.sin(a),dx=p.x-landing.x,dz=p.z-landing.z;
        const x=clamp(dx*c+dz*s,-landing.hx+.02,landing.hx-.02),z=clamp(-dx*s+dz*c,-landing.hz+.02,landing.hz-.02);
        p.x=landing.x+x*c-z*s;p.z=landing.z+x*s+z*c;
        this.event('grip');
      }
      this.land(landing);
    }else{
      if(ceiling<end.y)p.vy=0;
      p.y=ceiling;
    }
  }
  hazards(dt){
    const p=this.player;
    for(let f=this.windowLow;f<=this.windowHigh;f++)for(const b of this.stages[f].hazards){
      const x=p.x-b.x,z=p.z-b.z,y=p.y-b.y;
      if(y<-.50||y>3||Math.abs(x)>5.2||Math.abs(z)>5.2)continue;
      if(b.kind==='updraft'){
        if(!p.grounded&&Math.abs(x)<b.hx+.48&&Math.abs(z)<b.hz+.48&&y<2.8)p.vy=Math.min(9,p.vy+(p.vy>0?11:8.5)*dt);
        continue;
      }
      const h=hazardState(b,this.worldTime,this.hazardSample);
      const side=b.east?z:x,along=b.east?x:-z;
      if(b.kind==='wind'){
        if(Math.abs(side)<2.85&&Math.abs(along)<3.15){
          const push=h.force*dt*(p.grounded?.47:1);
          if(b.east)this.kickZ+=push;else this.kickX+=push;
        }
        continue;
      }
      if(this.worldTime<this.hitAfter)continue;
      let nx=0,nz=0,impact=0;
      if(b.kind==='spinner'){
        const c=Math.cos(h.angle),s=Math.sin(h.angle);
        const endGap=Math.max(0,Math.abs(x*c+z*s)-h.length);
        const sideGap=Math.max(0,Math.abs(-x*s+z*c)-.135);
        if(y>.47||endGap*endGap+sideGap*sideGap>R*R)continue;
        const sign=x*c+z*s>=0?1:-1;
        nx=-s*sign;nz=c*sign;impact=4.9;
      }else{
        if(b.kind==='bird'&&(!h.active||y>h.lift+.38||y+BODY<h.lift-.23))continue;
        if(b.kind==='piston'&&(!h.active||y>.97))continue;
        if(b.kind==='ram'&&y>.86)continue;
        const across=b.kind==='bird'?.49:.53,deep=b.kind==='bird'?.43:.405;
        const sideGap=Math.max(0,Math.abs(side-h.offset)-across),endGap=Math.max(0,Math.abs(along)-deep);
        if(endGap*endGap+sideGap*sideGap>R*R)continue;
        nx=b.east?0:h.side;nz=b.east?h.side:0;impact=b.kind==='bird'?8.0:b.kind==='piston'?6.3*(this.gripActive?.4:1):8.6;
      }
      this.kickX=nx*impact;this.kickZ=nz*impact;
      this.hitAfter=this.worldTime+.76;this.event('hit',{kind:b.kind});
    }
  }
  step(dt,input){
    const p=this.player;
    this.previous.x=p.x;this.previous.y=p.y;this.previous.z=p.z;
    const t=this.worldTime;this.worldTime+=dt;
    this.refreshContacts(Math.min(p.y,p.y+p.vy*dt)-.45,Math.max(p.y,p.y+p.vy*dt)+BODY+.45);
    for(let f=this.windowLow;f<=this.windowHigh;f++)movePlatforms(this.stages[f],this.worldTime,t);
    const b=p.support;
    if(b){
      if(!solidAt(b,this.worldTime,this.solved)){this.leaveSupport(COYOTE);}
      else if(b.kind==='rotor'){
        const a=b.angle-b.prevAngle,c=Math.cos(a),s=Math.sin(a),x=p.x-b.x,z=p.z-b.z;
        this.axis('x',x*c-z*s-x);this.axis('z',x*s+z*c-z);
      }else if(b.kind==='moving'||b.kind==='lift'){
        this.axis('x',b.x-b.prevX);this.axis('z',b.z-b.prevZ);p.y=b.y;
      }
    }
    if(this.buffer>0&&(p.grounded||this.edge>0))this.beginJump();
    this.buffer=Math.max(0,this.buffer-dt);
    if(input.turn)this.look(input.turn*dt*1.7,0);
    const forward=input.forward||0,side=input.side||0;
    if(this.emote){
      if(Math.abs(forward)>.05||Math.abs(side)>.05||!p.grounded||!canPlayEmoteAt(this)||this.questionVisible)this.stopEmote();
      else this.tickEmote(dt);
    }
    const k=SPEED*(this.worldTime<this.speedUntil?1.30:1)/Math.max(1,Math.hypot(forward,side));
    const sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),ice=p.support?.kind==='ice';
    const ordinary=p.grounded?45:26,slip=forward||side?8.6:4;
    const acceleration=ice?(this.gripActive?slip/.4:slip):ordinary;
    p.vx=approach(p.vx,(sy*forward+cy*side)*k,acceleration*dt);
    p.vz=approach(p.vz,(-cy*forward+sy*side)*k,acceleration*dt);
    const decay=Math.exp(-dt*(p.grounded?3.15:2.25));
    this.kickX*=decay;this.kickZ*=decay;this.hazards(dt);
    const belt=p.support?.kind==='conveyor'?p.support:null;
    const pull=(this.gripActive?.4:1)*2.05;
    this.axis('x',(p.vx+this.kickX+(belt?.beltX||0)*pull)*dt);this.axis('z',(p.vz+this.kickZ+(belt?.beltZ||0)*pull)*dt);
    if(p.grounded&&!onBox(p.support,p.x,p.z))this.leaveSupport(COYOTE);
    if(!p.grounded){
      this.spaceGravity=false;
      for(let f=this.windowLow;f<=this.windowHigh;f++){
        const zone=this.stages[f].lowZone;
        if(zone&&p.y>zone.y-.7&&p.y<zone.y+3.8&&onBox(zone,p.x,p.z,2.0)){this.spaceGravity=true;break;}
      }
      this.vertical(dt);this.edge=Math.max(0,this.edge-dt);
      if(!p.grounded&&p.vy<0&&p.y<this.leaveHeight-2.45){
        if(this.shieldAnchor&&!solidAt(this.shieldAnchor,this.worldTime,this.solved))this.shieldAnchor=this.priorSafe&&solidAt(this.priorSafe,this.worldTime,this.solved)?this.priorSafe:this.stage.start;
        this.useShield();
      }
    }
    if(p.y< -8.0)this.respawn('fall');
  }
  advanceTo(time,input){
    if(this.status!=='playing'||!Number.isFinite(time)||time<=this.clock)return;
    const seconds=(time-this.clock)/1000;
    this.clock=time;
    this.tick(seconds,input);
  }
  tick(seconds,input={}){
    if(this.status!=='playing'||!Number.isFinite(seconds)||seconds<=0)return;
    // Retain time debt during a long stall so the clock and all moving objects stay together.
    this.accumulator+=seconds;
    let steps=Math.min(480,Math.floor((this.accumulator+1e-10)/STEP));
    while(steps-- > 0&&this.status==='playing'){
      this.accumulator-=STEP;this.elapsed+=STEP;this.step(STEP,input);
    }
    if(this.status!=='playing')this.accumulator=0;
  }
}
