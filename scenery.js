import {H,clamp,choices,makeFloor,nearFloors,movePlatforms,solidAt,hazardState,beatState,isTimedPlatform} from './world.js';
import {isHellCourse,hellFloorConfig} from './hell-config.js';
import {collapseState,isFakePreviewActive,hiddenRevealLevel} from './platforms/index.js';
import {HazardPool,sampleFloorHazards,renderHellHazards} from './hazards/index.js';
import {Mesh} from './mesh.js';
import {TILE} from './tiles.js';

const paint={
  catch:['#f4d184','#ac8356'],start:['#79e5a8','#27866e'],plaza:['#fff0c0','#b69b65'],exit:['#9ae5b7','#428d79'],link:['#b5e7bc','#508773'],
  moving:['#ffbf61','#a66849'],lift:['#ffbd63','#a66849'],ice:['#b7f4ff','#4a9db9'],
  crumble:['#e7af83','#9f694f'],spinner:['#ffb28e','#a46159'],ram:['#ffb68d','#a56354'],
  bird:['#f8cd8f','#ad795b'],wind:['#9ed9ef','#4c8faa'],base:['#91c69f','#917b60'],summit:['#ffdc78','#bf8840']
};
Object.assign(paint,{
  jumpBoost:['#ffe16a','#b47e28'],speedBoost:['#a4ef68','#579444'],
  fade:['#ffbb84','#b17765'],beatRed:['#ff8079','#ab5161'],beatBlue:['#75baff','#4779a7'],
  switch:['#ffe270','#966d2b'],bridge:['#b1e475','#608c51'],conveyor:['#ffd285','#88704d'],
  piston:['#ffc291','#9a625c'],rotor:['#7ce3cf','#528a95'],updraft:['#8debf7','#547eb6'],lowGravity:['#c6a9ff','#7565a3'],
  hellNarrow:['#99605a','#4a262c'],hellCollapse:['#e39666','#6b362b'],hellMoving:['#df9d54','#6b3f2b'],
  hellLift:['#c795e0','#54356b'],hellIce:['#9fe8ff','#3a7899'],hellConveyor:['#e8b85d','#6e4d2b'],
  hellFake:['#7e6173','#3b2636'],hellHidden:['#2c2233','#1c1524'],hellBlocker:['#3c2430','#24141d']
});
const digitSegments=[[0,.46,.53,.10],[.245,.23,.10,.46],[.245,-.23,.10,.46],[0,-.46,.53,.1],[-.245,-.23,.1,.46],[-.245,.23,.1,.46],[0,0,.53,.1]];
const surfaces={start:TILE.grass,base:TILE.grass,catch:TILE.wood,beam:TILE.wood,plaza:TILE.wood,link:TILE.wood,ice:TILE.ice,crumble:TILE.crumble,spinner:TILE.hazard,ram:TILE.hazard,bird:TILE.wood,moving:TILE.wood,lift:TILE.metal,wind:TILE.stone,summit:TILE.metal,answer:TILE.fabric};
Object.assign(surfaces,{jumpBoost:TILE.jumpBoost,speedBoost:TILE.speedBoost,
  fade:TILE.fading,beatRed:TILE.beatRed,beatBlue:TILE.beatBlue,switch:TILE.switch,bridge:TILE.bridge,
  piston:TILE.piston,rotor:TILE.rotor,updraft:TILE.updraft,lowGravity:TILE.lowGravity,
  hellNarrow:TILE.stone,hellCollapse:TILE.fading,hellMoving:TILE.metal,hellLift:TILE.metal,
  hellIce:TILE.ice,hellFake:TILE.stone,hellHidden:TILE.stone,hellBlocker:TILE.metal});
const digits=[[1,2],[0,1,6,4,3],[0,1,6,2,3]];
const sceneryKinds=new Set(['rail','post','girder','column','flagpole']);

function arrow(m,b,to,color,scale=1){
  const angle=Math.atan2(to.x-b.x,-(to.z-b.z)),dx=Math.sin(angle),dz=-Math.cos(angle);
  for(const s of [-1,1]){
    m.box(b.x+Math.cos(angle)*s*.20*scale,b.y+.014,b.z+Math.sin(angle)*s*.20*scale,
      .16*scale,.025,.65*scale,color,angle-s*.68);
  }
  m.box(b.x-dx*.26*scale,b.y+.015,b.z-dz*.26*scale,.16*scale,.026,.45*scale,color,angle);
}
function flag(m,x,y,z,color,large=false){
  const scale=large?1.4:1;
  m.box(x+.48*scale,y+1.98*scale,z,.99*scale,.52*scale,.10*scale,color);
  m.box(x+.99*scale,y+1.80*scale,z,.25*scale,.25*scale,.09*scale,color);
}
function platform(m,st,b,detail,home,open,t=0,game=null){
  const k=b.kind;
  if(sceneryKinds.has(k)){
    const color=k==='post'?'#375b67':k==='rail'?'#f0dfab':k==='girder'?st.zone[1]:'#678895';
    m.box(b.x,b.y-b.height/2,b.z,b.hx*2,b.height,b.hz*2,color,0,0,k==='rail'?TILE.wood:TILE.metal);
    if(k==='flagpole')flag(m,b.x,b.y-b.height,b.z,'#21cc86');
    if(k==='post'&&detail)m.box(b.x,b.y+.06,b.z,.34,.14,.34,open?'#5ae59d':'#ff796b');
    return;
  }
  if(k==='hellBlocker'){
    m.box(b.x,b.y-b.height/2,b.z,b.hx*2,b.height,b.hz*2,'#3c2430',0,0,TILE.metal);
    m.box(b.x,b.y-.10,b.z,b.hx*2+.04,.12,b.hz*2+.04,'#963e4a',0,0,TILE.metal);
    return;
  }
  if(k==='gate'){
    const bottom=b.y-b.height;
    for(const h of [.5,1.55,2.70])m.box(b.x,bottom+h,b.z,b.hx*2,.19,.25,'#e56b58',0,0,TILE.hazard);
    if(detail)for(const x of [-2.9,-1.46,0,1.46,2.9])m.box(b.x+x,bottom+1.52,b.z,.16,2.6,.20,'#f2a077');
    return;
  }
  const colors=paint[k]||[st.zone[0],st.zone[1]];
  const top=k==='answer'?(b.eliminated?'#9caeaf':choices[b.option]):colors[0], edge=k==='answer'?'#577985':colors[1];
  const material=(k==='conveyor'||k==='hellConveyor')?(b.beltX>0?TILE.conveyorEast:b.beltX<0?TILE.conveyorWest:b.beltZ>0?TILE.conveyorSouth:TILE.conveyorNorth):(surfaces[k]??TILE.stone);
  const angle=b.angle||0;
  let face=top,edgeColor=edge;
  if(k==='fade'&&b.hiddenAt>t&&b.hiddenAt-t<=1)face=['#fff5d9','#f8d8b0','#f5cba0','#efba8c'][Math.min(3,Math.floor((b.hiddenAt-t)*4))];
  if((k==='beatRed'||k==='beatBlue')&&beatState(b,t).warning&&Math.floor(t*10)%2)face='#ffefd6';
  if(k==='switch'&&b.bridge.until>t)face='#b8fa87';
  if(k==='bridge'&&b.until-t<1.25&&Math.floor(t*8)%2)face='#fff2a6';
  if(k==='hellCollapse'){
    const cs=collapseState(b,t);
    if(cs.phase==='warning')face=cs.blinkOn?'#ff5b4a':'#fff2c2';
  }
  if(k==='hellHidden'){
    const reveal=home?.5:hiddenRevealLevel(b,game?.player);
    face=reveal>.55?'#4a3b59':'#2c2233';
    edgeColor=reveal>.55?'#2a2035':'#1c1524';
  }
  m.box(b.x,b.y-b.height*.56,b.z,b.hx*2,b.height*.88,b.hz*2,edgeColor,angle,0,material===TILE.grass?TILE.soil:material);
  m.box(b.x,b.y-.063,b.z,b.hx*2,.126,b.hz*2,face,angle,0,material);
  if(k==='summit'){
    m.box(b.x-1.65,b.y+1.60,b.z+1.22,.17,3.20,.17,'#446172');
    flag(m,b.x-1.65,b.y,b.z+1.22,'#ff805b',true);
  }
  if(!detail)return;
  if(k==='conveyor'){
    arrow(m,b,{x:b.x+b.beltX,z:b.z+b.beltZ},'#654c32',.85);
  }else if(k==='hellConveyor'){
    arrow(m,b,{x:b.x+b.beltX,z:b.z+b.beltZ},'#52341b',.88);
  }else if(k==='updraft'){
    for(let i=0;i<2;i++){const h=(t*.72+i*.74)%1.55;m.box(b.x+(i-.5)*.65,b.y+.15+h,b.z,.10,.36,.10,'#d6ffff');}
  }else if(k==='rotor'){
    m.box(b.x,b.y+.009,b.z,b.hx*1.5,.022,.12,'#e1fff6',angle);
  }else if(k==='answer'){
    if(b.eliminated){for(const turn of [-.77,.77])m.box(b.x,b.y+.026,b.z,1.18,.042,.15,'#5c6c74',turn);return;}
    const s=1.40;
    for(const idx of digits[b.option]){
      const [x,y,w,h]=digitSegments[idx];
      m.box(b.x-x*s,b.y+.022,b.z+y*s,w*s,.04,h*s,'#224552');
      m.box(b.x-x*.52,b.y-.25+y*.45,b.z-b.hz-.012,w*.52,h*.45,.02,'#fff5d9');
    }
  }else if(k==='plaza'){
    for(const [i,a] of st.answers.entries())if(a.hiddenAt!==-Infinity)m.box(a.x,b.y+.014,b.z+b.hz-.26,1.38,.025,.16,choices[i]);
  }else if(k==='ice'){
    for(const s of [-1,0,1])m.box(b.x+s*.40,b.y+.016,b.z+s*.27,.12,.028,.90,'#f1fdff',-.64);
  }else if(k==='hellIce'){
    for(const s of [-1,0,1])m.box(b.x+s*.36,b.y+.016,b.z+s*.24,.10,.026,.82,'#f1fdff',-.64);
  }else if(k==='hellCollapse'){
    const cs=collapseState(b,t);
    if(cs.phase==='warning')for(const s of [-1,1])m.box(b.x,b.y+.018,b.z+s*(b.hz*.45),b.hx*1.6,.024,.12,cs.blinkOn?'#fff6cc':'#ff3d33');
  }else if(k==='hellFake'){
    const preview=isFakePreviewActive(game,t),rule=b.fakeRule;
    const emblemColor=b.fakeReal?(rule?.safeColor||'#48d69a'):(rule?.fakeColor||'#d46a6a');
    if(b.fakeReal){
      const pat=rule?.pattern||'bar';
      if(pat==='bar')m.box(b.x,b.y+.018,b.z,b.hx*1.35,.026,.28,emblemColor);
      else if(pat==='diamond')m.box(b.x,b.y+.018,b.z,.62,.026,.62,emblemColor,Math.PI/4);
      else for(const s of [-1,1])m.box(b.x+s*.34,b.y+.018,b.z,.18,.026,b.hz*1.25,emblemColor);
      if(preview){
        for(const s of [-1,1]){
          m.box(b.x+s*(b.hx-.07),b.y+.022,b.z,.09,.03,b.hz*1.9,'#59ff9e');
          m.box(b.x,b.y+.022,b.z+s*(b.hz-.07),b.hx*1.9,.03,.09,'#59ff9e');
        }
      }
    }else{
      m.box(b.x,b.y+.016,b.z,.48,.022,.48,emblemColor);
      if(preview){
        for(const turn of [-.78,.78])m.box(b.x,b.y+.028,b.z,Math.min(b.hx,b.hz)*1.55,.036,.15,'#ff3b3b',turn);
      }
    }
  }else if(k==='hellHidden'){
    const reveal=home?.5:hiddenRevealLevel(b,game?.player);
    if(reveal>.08){
      const rim=reveal>.55?'#8cf5ff':'#5c8aa8',tBar=.04+.06*reveal;
      for(const s of [-1,1]){
        m.box(b.x+s*(b.hx-.05),b.y+.018,b.z,tBar,.026,b.hz*1.95,rim);
        m.box(b.x,b.y+.018,b.z+s*(b.hz-.05),b.hx*1.95,.026,tBar,rim);
      }
    }
    if(reveal>.65&&b.next&&!b.noAutoNext)arrow(m,b,b.next,'#8cf5ff',.85);
  }else if(k==='crumble'){
    for(const s of [-1,1])m.box(b.x+s*.16,b.y+.017,b.z+s*.33,.09,.03,.77,'#855d50',s*.56);
  }else if(k==='base'){
    if(b.x>1)m.box(b.x,b.y+.012,b.z,.21,.02,b.hz*1.8,'#b8dbad');
  }else if(k!=='summit'&&b.next&&!b.noAutoNext){
    arrow(m,b,b.next,k==='start'||k==='step'||k==='beam'?'#edffdb':'#485c57',k==='beam'?.68:1);
  }
}

const shirts=['#3ad9b5','#ff896f','#b59bfb'];
const restingPose={lift:0,tuck:0,brace:0,compression:0};

function ceremonyAvatar(m,p,n,yaw,scale,cer){
  const shirt=shirts[n]||shirts[0],ayaw=yaw+cer.spinYaw,c=Math.cos(ayaw),s=Math.sin(ayaw);
  const cy=Math.cos(yaw),sy=Math.sin(yaw);
  const root={x:p.x+cy*cer.swayX*scale,y:p.y+cer.jumpY*scale,z:p.z+sy*cer.swayX*scale};
  function part(x,y,z,w,h,d,color,tilt=0,roll=0,extraYaw=0){
    const py=ayaw+extraYaw;
    m.box(root.x+(c*x-s*z)*scale,root.y+y*scale,root.z+(s*x+c*z)*scale,w*scale,h*scale,d*scale,color,py,tilt,color==='#eec590'||color==='#ffd7a5'?TILE.skin:TILE.fabric,roll);
  }
  const hip=.095+.215*Math.cos(1.06*cer.hipDrop)+.222*Math.cos(.99*cer.hipDrop);
  const bodyY=hip-.532+.024*cer.jumpY,lean=cer.bodyTilt,broll=cer.bodyRoll;
  for(const side of [-1,1]){
    const leg=side===-1?cer.leftLeg:cer.rightLeg;
    const thigh=leg.thigh,shin=leg.shin,lroll=leg.roll||0,lx=side*.18+(leg.dx||0);
    const tsin=Math.sin(thigh),tcos=Math.cos(thigh),lrc=Math.cos(lroll),lrs=Math.sin(lroll);
    const kneeX=lx+.215*lrs,kneeY=hip-.215*lrc*tcos,kneeZ=-.215*lrc*tsin;
    const sc=Math.cos(shin),ss=Math.sin(shin);
    const ankleX=kneeX+.222*lrs,ankleY=kneeY-.222*lrc*sc,ankleZ=kneeZ-.222*lrc*ss;
    part((lx+kneeX)/2,(hip+kneeY)/2,kneeZ/2,.30,.235,.34,'#36536e',thigh,lroll);
    part((kneeX+ankleX)/2,(kneeY+ankleY)/2,(kneeZ+ankleZ)/2,.28,.235,.30,'#324d66',shin,lroll);
    part(ankleX,ankleY,ankleZ-.035,.32,.15,.42,'#273e53',shin*.3,lroll);

    const arm=side===-1?cer.leftArm:cer.rightArm;
    const pitch=arm.pitch,aroll=arm.roll||0,ay=arm.yaw||0;
    const sx=side*.47+(arm.dx||0),sy0=1.10+bodyY+(arm.dy||0),sz=-.06*lean+(arm.dz||0);
    const ac=Math.cos(pitch),as=Math.sin(pitch),rc=Math.cos(aroll),rs=Math.sin(aroll);
    const dir=(len)=>({x:len*rs,y:-len*rc*ac,z:-len*rc*as});
    const u=dir(.22),h=dir(.51);
    part(sx+u.x,sy0+u.y,sz+u.z,.245,.45,.32,shirt,pitch,aroll,ay);
    part(sx+h.x,sy0+h.y,sz+h.z,.23,.18,.29,'#eec590',pitch,aroll,ay);
  }
  part(0,.84+bodyY,-.13*lean,.70,.71,.43,shirt,lean,broll);
  part(0,.87+bodyY,.245-.16*lean,.44,.42,.12,'#37717a',lean,broll);
  part(0,.95+bodyY,.31-.22*lean,.28,.055,.033,'#ffdc82',lean,broll);
  const headY=1.40+bodyY,headZ=-.45*lean,headX=-.26*Math.sin(broll);
  const hy=cer.headYaw,ht=cer.headTilt,hr=cer.headRoll;
  const hcy=Math.cos(hy),hsy=Math.sin(hy),hcr=Math.cos(hr),hsr=Math.sin(hr),hct=Math.cos(ht),hst=Math.sin(ht);
  function headPart(ox,oy,oz,w,h,d,color){
    const rx=ox*hcr-oy*hsr,ry0=ox*hsr+oy*hcr;
    const ry=ry0*hct-oz*hst,rz0=ry0*hst+oz*hct;
    const fx=rx*hcy-rz0*hsy,fz=rx*hsy+rz0*hcy;
    part(headX+fx,headY+ry,headZ+fz,w,h,d,color,ht,hr,hy);
  }
  headPart(0,0,0,.57,.51,.51,'#ffd7a5');
  headPart(0,.27,.006,.60,.13,.53,'#483b45');
  for(const side of [-1,1])headPart(side*.12,.03,-.26,.06,.08,.025,'#243f4b');
  headPart(0,-.10,-.26,.15,.035,.025,'#986951');
  if(cer.prop?.kind==='camera'){
    const flash=cer.prop.flash;
    part(0,1.25+bodyY,-.56,.34,.22,.18,'#2c3a44',.05,hr*.5);
    part(0,1.25+bodyY,-.66,.13,.13,.04,flash?'#fffbe0':'#95e8ff',.05,hr*.5);
    if(flash)part(.11,1.34+bodyY,-.64,.09,.09,.04,'#ffe875',.05,hr*.5);
  }
}

function avatar(m,p,n,yaw=0,scale=1,stride=0,pose=restingPose,ceremony=null){
  if(ceremony){ceremonyAvatar(m,p,n,yaw,scale,ceremony);return;}
  const shirt=shirts[n]||shirts[0],c=Math.cos(yaw),s=Math.sin(yaw);
  const {lift,tuck,brace,compression}=pose;
  function part(x,y,z,w,h,d,color,tilt=0){
    m.box(p.x+(c*x-s*z)*scale,p.y+y*scale,p.z+(s*x+c*z)*scale,w*scale,h*scale,d*scale,color,yaw,tilt,color==='#eec590'||color==='#ffd7a5'?TILE.skin:TILE.fabric);
  }
  const hip=.095+.215*Math.cos(1.06*compression)+.222*Math.cos(.99*compression);
  const bodyY=hip-.532+.024*lift,lean=.11*lift+.09*tuck+.15*compression;
  for(const side of [-1,1]){
    const lead=side===-1;
    const thigh=side*stride+(lead?.63:-.32)*lift+(lead?1.02:.63)*tuck+(lead?.27:-.22)*brace+1.06*compression;
    const shin=side*stride*.7-(lead?.34:.70)*lift-(lead?.56:1.12)*tuck-.20*brace-.99*compression;
    const kneeY=hip-.215*Math.cos(thigh),kneeZ=-.215*Math.sin(thigh);
    const ankleY=kneeY-.222*Math.cos(shin),ankleZ=kneeZ-.222*Math.sin(shin);
    part(side*.18,(hip+kneeY)/2,kneeZ/2,.30,.235,.34,'#36536e',thigh);
    part(side*.18,(kneeY+ankleY)/2,(kneeZ+ankleZ)/2,.28,.235,.30,'#324d66',shin);
    part(side*.18,ankleY,ankleZ-.035,.32,.15,.42,'#273e53',shin*.3);

    const arm=-side*stride+(lead?.84:1.61)*lift+(lead?1.64:.97)*tuck+.72*brace-.35*compression;
    const shoulderY=1.10+bodyY,shoulderZ=-.06*lean,armX=side*(.47+.06*brace);
    part(armX,shoulderY-.22*Math.cos(arm),shoulderZ-.22*Math.sin(arm),.245,.45,.32,shirt,arm);
    part(armX,shoulderY-.51*Math.cos(arm),shoulderZ-.51*Math.sin(arm),.23,.18,.29,'#eec590',arm);
  }
  part(0,.84+bodyY,-.13*lean,.70,.71,.43,shirt,lean);
  const headY=1.40+bodyY,headZ=-.45*lean;
  part(0,headY,headZ,.57,.51,.51,'#ffd7a5');
  part(0,headY+.27,headZ+.006,.60,.13,.53,'#483b45');
  for(const side of [-1,1])part(side*.12,headY+.03,headZ-.26,.06,.08,.025,'#243f4b');
  part(0,headY-.10,headZ-.26,.15,.035,.025,'#986951');
  part(0,.87+bodyY,.245-.16*lean,.44,.42,.12,'#37717a',lean);
  part(0,.95+bodyY,.31-.22*lean,.28,.055,.033,'#ffdc82',lean);
}

function firstPersonArms(m,eye,n,aspect,fov){
  const {lift,tuck,brace,compression}=eye.pose;
  const reach=clamp(.90*lift+.80*tuck+.68*brace+.45*compression,0,1);
  const sy=Math.sin(eye.yaw),cy=Math.cos(eye.yaw),sp=Math.sin(eye.pitch),cp=Math.cos(eye.pitch);
  const depth=.38,span=depth*Math.tan(fov*Math.PI/360);
  for(const side of [-1,1]){
    const right=side*span*aspect*(.68-.05*tuck);
    const up=span*(-1.39+.61*reach+side*.10*lift);
    const yaw=eye.yaw-side*.13,tilt=eye.pitch+.80+.30*lift;
    function block(height,forward,w,h,d,color){
      const y=up+height*span,z=depth+forward*span;
      m.box(eye.x+cy*right-sy*sp*y+sy*cp*z,eye.y+cp*y+sp*z,
        eye.z+sy*right+cy*sp*y-cy*cp*z,w*span,h*span,d*span,color,yaw,tilt,color==='#ffd7a5'?TILE.skin:TILE.fabric);
    }
    block(-.18,-.09,.32,.49,.33,shirts[n]||shirts[0]);
    block(.014,.16,.29,.27,.30,'#ffd7a5');
  }
}
function danger(m,b,t,state,detail){
  const h=hazardState(b,t,state),{x,y,z}=b;
  const axis=b.east?'z':'x';
  const at=d=>axis==='z'?[x,z+d]:[x+d,z];
  if(b.kind==='spinner'){
    m.box(x,y+.32,z,2*h.length,.27,.27,'#e6534d',h.angle,0,TILE.hazard);
    m.box(x,y+.21,z,.36,.42,.36,'#72505a');
    if(detail)for(const s of [-1,1]){
      const d=s*(h.length-.18);m.box(x+Math.cos(h.angle)*d,y+.32,z+Math.sin(h.angle)*d,.25,.29,.29,'#ffdc76',h.angle);}
  }else if(b.kind==='piston'||b.kind==='ram'){
    if(b.kind==='piston'){
      const [wx,wz]=at(-2.55),[sx,sz]=at((-2.45+h.offset)/2),span=Math.max(.1,h.offset+2.45);
      m.box(wx,y+.49,wz,b.east?1.18:.42,1.0,b.east?.42:1.18,h.warning?'#ffe178':'#805864',0,0,TILE.metal);
      m.box(sx,y+.39,sz,b.east?.42:span,.38,b.east?span:.42,'#a0b5b6',0,0,TILE.metal);
    }
    const [cx,cz]=at(h.offset);
    m.box(cx,y+.39,cz,b.east?.81:1.06,.78,b.east?1.06:.81,'#e65e56',0,0,TILE.hazard);
    if(detail)m.box(cx,y+.80,cz,.65,.08,.65,'#ffe08a');
  }else if(b.kind==='bird'){
    const [signX,signZ]=at(-h.side*Math.min(1.3,(b.east?b.hz:b.hx)-.35));
    if(detail)m.box(signX,y+.028,signZ,.65,.05,.65,h.warning?'#ff603f':'#f4bd5a');
    if(!h.active&&!h.warning)return;
    const [cx,cz]=at(h.warning?-h.side*4.6:h.offset);
    const face=b.east?Math.PI/2:0,sg=h.side,lift=h.lift;
    m.box(cx,y+lift,cz,.80,.49,.47,'#4c527c',face,0,TILE.fabric);
    const [hx,hz]=at((h.warning?-sg*4.6:h.offset)+sg*.37);
    m.box(hx,y+lift+.18,hz,.43,.44,.43,'#74699a');
    m.box(hx+(b.east?0:sg*.24),y+lift+.13,hz+(b.east?sg*.24:0),.25,.15,.24,'#ffc061');
    const beat=.13*Math.sin(11*t);
    for(const s of [-1,1])m.box(cx+(b.east?s*.39:0),y+lift+beat,cz+(b.east?0:s*.39),.48,.13,.65,'#9c94ca',face);
  }else if(b.kind==='wind'){
    const [cx,cz]=at(-Math.min(1.03,(b.east?b.hz:b.hx)-.10));
    m.box(cx,y+.49,cz,.10,.97,.10,'#345569');
    const d=h.side*(h.active?.50:h.warning?.33:.16);
    m.box(cx+(b.east?0:d/2),y+.88,cz+(b.east?d/2:0),b.east?.12:Math.abs(d),.22,b.east?Math.abs(d):.12,h.warning?'#ffd273':h.active?'#f47c55':'#f6f1c5');
    if(h.active&&detail)for(const s of [-1,1]){
      const pos=(t*4+s*1.5)%3-1.5,[wx,wz]=at(pos*h.side);
      m.box(wx+(b.east?s*.44:0),y+.70+s*.21,wz+(b.east?0:s*.44),b.east?.07:.74,.06,b.east?.74:.07,'#f1ffff');
    }
  }
}
const homeOpen={has:()=>true};
const shadowTones=['#1d3540','#2b4956','#3c5d6b'];
function dropShadow(m,sh){
  const k=clamp(sh.height/3.8,0,1),size=.56-.26*k;
  const color=shadowTones[k<.33?0:k<.70?1:2];
  for(const angle of [0,Math.PI/4])m.box(sh.x,sh.y+.022,sh.z,size,.012,size,color,angle);
}
export class TowerScene{
  constructor(){
    this.fixed=new Mesh(32768);this.dynamic=new Mesh(8192);this.stages=[];this.game=undefined;this.state={};
    this.hellHazardPool=new HazardPool(48);
  }
  prepare(course,game,character){
    const courseId=course?.id||'',total=Math.max(1,course?.questions.length||1),f=game?.visibleFloor??-1,home=!game;
    const time=game?.worldTime||0,interval=course?.checkpointEvery||3;
    const version=game?.sceneVersion||0,score=game?.solved.size||0;
    if(this.game===game&&this.courseId===courseId&&this.total===total&&this.floor===f&&this.interval===interval&&this.character===character&&
       this.version===version&&this.score===score&&time<this.nextChange)return;
    Object.assign(this,{game,courseId,total,floor:f,interval,character,version,score,nextChange:Infinity});
    const floors=home?Array.from({length:Math.min(total,9)},(_,i)=>i):nearFloors(f,total);
    const hardBoost=course?.id==='allstar-hard-20'?.14:0;
    const hell=isHellCourse(course);
    this.stages=floors.map(i=>game?game.stages[i]:makeFloor(i,interval,false,total,hardBoost,hell?hellFloorConfig(i):null));
    this.fixed.reset();
    const open=game?.solved||homeOpen;
    for(const st of this.stages){
      const detail=!home&&Math.abs(st.floor-f)<=1,near=home?st.floor<=2:Math.abs(st.floor-f)<=1;
      for(const b of st.solids){
        if(b.kind==='hellBlocker'){
          if(near)platform(this.fixed,st,b,detail,home,open.has(st.floor));
          continue;
        }
        if(isTimedPlatform(b)||b.kind==='switch'||(near&&b.kind==='updraft'))continue;
        for(const change of [b.hiddenAt,b.backAt])if(change>time)this.nextChange=Math.min(this.nextChange,change);
        if(b.kind==='gate'&&home||!solidAt(b,time,open))continue;
        if(near&&(b.kind==='moving'||b.kind==='lift'||b.kind==='rotor'||b.kind==='hellMoving'||b.kind==='hellLift'))continue;
        if(!near&&!home&&Math.abs(f-st.floor)>2){
          if(['post','girder','rail','flagpole','gate'].includes(b.kind))continue;
          this.fixed.box(b.x,b.y-b.height/2,b.z,b.hx*2,b.height,b.hz*2,(paint[b.kind]||st.zone)[0],0,0,surfaces[b.kind]??TILE.stone);
          continue;
        }
        platform(this.fixed,st,b,detail,home,open.has(st.floor));
      }
    }
    if(home)avatar(this.fixed,this.stages[0].start,character,Math.PI*.80,2);
  }
  animate(time,game,camera,aspect=1.6){
    this.dynamic.reset();
    for(const st of this.stages){
      const near=game?Math.abs(st.floor-this.floor)<=1:st.floor<=2;
      for(const b of st.pads){
        if(b.kind.startsWith('hell')&&!near)continue;
        if(!isTimedPlatform(b)&&b.kind!=='switch'&&!(near&&b.kind==='updraft'))continue;
        if(solidAt(b,time,game?.solved||homeOpen))platform(this.dynamic,st,b,near, !game,false,time,game);
        else if(near&&(b.kind==='beatRed'||b.kind==='beatBlue'||b.kind==='bridge')){
          const tint=b.kind==='beatRed'?'#dd7777':b.kind==='beatBlue'?'#749ac7':'#a8c87f';
          for(const x of [-1,1])this.dynamic.box(b.x+x*(b.hx-.08),b.y-.19,b.z,.10,.10,b.hz*1.75,tint);
        }else if(near&&b.kind==='hellCollapse'&&Number.isFinite(b.backAt)&&b.backAt-time<.45){
          for(const sx of [-1,1])for(const sz of [-1,1])this.dynamic.box(b.x+sx*(b.hx-.12),b.y-.08,b.z+sz*(b.hz-.12),.14,.08,.14,'#c97b38');
        }
      }
      if(!near)continue;
      if(!game)movePlatforms(st,time);
      for(const b of st.movers)platform(this.dynamic,st,b,!!game,!game,false,time,game);
      for(const b of st.hazards)danger(this.dynamic,b,time,this.state,!!game);
      if(st.hellHazards?.length){
        this.hellHazardPool.reset();
        sampleFloorHazards(st.hellHazards,time,this.hellHazardPool);
        renderHellHazards(this.dynamic,this.hellHazardPool,time,TILE);
      }
      for(const b of st.pads)if(b.kind==='crumble'&&Number.isFinite(b.hiddenAt)&&time<b.hiddenAt){
        this.dynamic.box(b.x,b.y+.018,b.z,b.hx*2-.05,.026,b.hz*2-.05,Math.floor(time*12)%2?'#e9795d':'#ffd383');
      }
    }
    if(game&&camera?.showAvatar){
      const p=game.player,speed=Math.hypot(p.vx,p.vz);
      const stride=p.grounded?Math.sin(time*10)*Math.min(.47,speed*.08)*(1-camera.pose.compression):0;
      avatar(this.dynamic,camera.foot,this.character,p.yaw,1,stride,camera.pose,camera.ceremony||null);
      if(camera.shadow)dropShadow(this.dynamic,camera.shadow);
    }else if(game&&camera?.showHands){
      firstPersonArms(this.dynamic,camera,this.character,aspect,Math.min(88,game.fov+camera.fovLift));
    }
  }
}
