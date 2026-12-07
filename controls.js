import {clamp} from './world.js';
export class TouchRoles{
  constructor(){this.reset();}
  reset(){this.ids={stick:null,look:null,jump:null,ability:null};this.axis={forward:0,side:0};this.last=null;}
  begin(role,id,x=0,y=0){if(this.ids[role]!==null||Object.values(this.ids).includes(id))return false;this.ids[role]=id;if(role==='look')this.last={x,y};return true;}
  moveStick(id,x,y){if(this.ids.stick!==id)return;const d=Math.hypot(x,y),s=clamp((d-.11)/.89,0,1);this.axis={forward:d?-y/d*s:0,side:d?x/d*s:0};}
  moveLook(id,x,y){if(this.ids.look!==id)return null;const a=[x-this.last.x,y-this.last.y];this.last={x,y};return a;}
  end(id){const key=Object.keys(this.ids).find(k=>this.ids[k]===id);if(!key)return;this.ids[key]=null;if(key==='look')this.last=null;if(key==='stick')this.axis={forward:0,side:0};return key;}
}
export class PlayerControls{
  constructor({area,stick,knob,button,abilityButton,useAbility,getGame,sensitivity,shortcut,reading=()=>false,viewing=()=>false,layout=null,beforeInput}){Object.assign(this,{area,stick,knob,button,abilityButton,useAbility,getGame,sensitivity,shortcut,reading,viewing,layout});this.captures=new Map();this.keys=new Set();this.roles=new TouchRoles();if(beforeInput)this.bindClock(beforeInput);this.bind();}
  bindClock(advance){
    // Settle the previous input up to the event, even if two events land between frames.
    for(const type of ['keydown','keyup','pointerdown','pointerup','pointercancel','lostpointercapture','click','blur','resize'])
      window.addEventListener(type,advance,true);
    window.addEventListener('pointermove',e=>{if(this.captures.has(e.pointerId))advance(e);},true);
    document.addEventListener('mousemove',e=>{if(document.pointerLockElement===this.area)advance(e);},true);
    document.addEventListener('visibilitychange',advance,true);
  }
  get live(){return this.getGame()?.status==='playing'&&!this.reading()&&!document.querySelector('dialog[open]');}
  input(){if(!this.live)return {forward:0,side:0,turn:0};const k=this.keys;return {forward:clamp(this.roles.axis.forward+Number(k.has('KeyW')||k.has('ArrowUp'))-Number(k.has('KeyS')||k.has('ArrowDown')),-1,1),
    side:clamp(this.roles.axis.side+Number(k.has('KeyD'))-Number(k.has('KeyA')),-1,1),turn:Number(k.has('ArrowRight'))-Number(k.has('ArrowLeft'))};}
  reset(unlock=true){for(const id of Object.values(this.roles.ids))if(id!==null)this.finish(id);this.roles.reset();this.keys.clear();this.mouseStart=null;
    if(unlock&&document.pointerLockElement===this.area)document.exitPointerLock?.();}
  finish(id){
    const role=this.roles.end(id);
    if(!role)return;
    const capture=this.captures.get(id);
    this.captures.delete(id);
    try{if(capture?.hasPointerCapture(id))capture.releasePointerCapture(id);}catch{}
    if(role==='stick'){
      this.knob.style.transform='translate(0,0)';
      this.stick.classList.remove('engaged');
      this.layout?.restore();
    }else if(role==='look'){this.mouseStart=null;this.area.classList.remove('engaged');}
    else (role==='ability'?this.abilityButton:this.button)?.classList.remove('engaged');
  }
  look(dx,dy,touch){if(this.live||this.viewing()){const k=this.sensitivity()*(touch?.0041:.0026);this.getGame().look(clamp(dx,-160,160)*k,clamp(dy,-160,160)*k);}}
  stickMove(e){const rect=this.stick.getBoundingClientRect(),r=rect.width*.35,x=(e.clientX-rect.left-rect.width/2)/r,y=(e.clientY-rect.top-rect.height/2)/r;
    this.roles.moveStick(e.pointerId,x,y);const d=Math.max(1,Math.hypot(x,y));this.knob.style.transform='translate('+Math.round(x/d*r)+'px,'+Math.round(y/d*r)+'px)';}
  bind(){const {area,stick,button}=this;
    for(const [el,baseRole] of [[area,'look'],[stick,'stick'],[button,'jump'],[this.abilityButton,'ability']]){
      if(!el)continue;
      el.addEventListener('contextmenu',e=>e.preventDefault());
      el.addEventListener('pointerdown',e=>{
        const mouse=e.pointerType==='mouse';
        const quizAbility=baseRole==='ability'&&this.reading()&&this.getGame()?.status==='playing'&&!document.querySelector('dialog[open]');
        if((!this.live&&!quizAbility&&!(this.viewing()&&baseRole==='look'))||e.button!==0)return;
        let role=baseRole;
        if(baseRole==='look'){
          if(document.pointerLockElement===area)return;
          if(!this.viewing()&&!mouse&&this.layout?.settings.stickMode!=='fixed'&&e.clientX<area.clientWidth*.45)role='stick';
        }
        if(!this.roles.begin(role,e.pointerId,e.clientX,e.clientY))return;
        e.preventDefault();this.captures.set(e.pointerId,el);
        try{el.setPointerCapture(e.pointerId);}catch{}
        if(role==='stick'){
          if(!mouse)this.layout?.touchCenter(e.clientX,e.clientY);
          stick.classList.add('engaged');this.stickMove(e);
        }else if(role==='ability'){
          el.classList.add('engaged');this.useAbility?.();
        }else if(role==='jump'){
          button.classList.add('engaged');this.getGame().jump();
        }else if(mouse)this.mouseStart=[e.clientX,e.clientY];
      });
      el.addEventListener('pointermove',e=>{
        if(this.captures.get(e.pointerId)!==el)return;
        if(e.clientX<0||e.clientY<0||e.clientX>=window.innerWidth||e.clientY>=window.innerHeight){this.finish(e.pointerId);return;}
        if(this.roles.ids.stick===e.pointerId)this.stickMove(e);
        else if(this.roles.ids.look===e.pointerId&&document.pointerLockElement!==area){
          const d=this.roles.moveLook(e.pointerId,e.clientX,e.clientY);if(d)this.look(d[0],d[1],e.pointerType!=='mouse');
        }
      });
      el.addEventListener('pointerup',e=>{
        const start=this.mouseStart,lock=this.roles.ids.look===e.pointerId&&start&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)<4;
        this.finish(e.pointerId);
        if(lock&&(this.live||this.viewing())&&document.getElementById('question-panel').hidden)try{area.requestPointerLock?.()?.catch?.(()=>{});}catch{}
      });
      for(const name of ['lostpointercapture','pointercancel'])el.addEventListener(name,e=>this.finish(e.pointerId));
    }
    this.abilityButton?.addEventListener('click',e=>{if(e.detail===0)this.useAbility?.();});
    button.addEventListener('click',e=>{if(e.detail===0&&this.live)this.getGame().jump();});
    document.addEventListener('mousemove',e=>{if(document.pointerLockElement===area)this.look(e.movementX,e.movementY,false);});
    window.addEventListener('pointerup',e=>this.finish(e.pointerId));window.addEventListener('pointercancel',e=>this.finish(e.pointerId));
    window.addEventListener('keydown',e=>{if(e.target?.matches?.('input,textarea,select,[contenteditable=true]')||document.querySelector('dialog[open]'))return;
      const game=this.getGame();
      if(this.viewing()){
        if(e.code==='Escape'&&!e.repeat){e.preventDefault();this.shortcut('Escape');}
        return;
      }
      if(game?.status!=='playing')return;
      if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)this.useAbility?.();return;}
      if(['Digit1','Digit2','Digit3'].includes(e.code)){
        if(!e.repeat)game.answer(Number(e.code.slice(-1))-1);
        return;
      }
      if(!e.repeat&&['Escape','KeyM','KeyV'].includes(e.code)){e.preventDefault();this.shortcut(e.code);return;}
      if(!this.live)return;
      if(['KeyR','KeyT'].includes(e.code)){if(!e.repeat){e.preventDefault();this.shortcut(e.code);}return;}
      if(e.code==='Space'||(e.code==='Enter'&&e.target===button)){
        e.preventDefault();
        if(!e.repeat&&!this.keys.has(e.code))game.jump();
      }else if(e.code.startsWith('Arrow'))e.preventDefault();
      this.keys.add(e.code);});
    window.addEventListener('keyup',e=>this.keys.delete(e.code));window.addEventListener('blur',()=>this.reset());window.addEventListener('resize',()=>this.reset(false));
    document.addEventListener('visibilitychange',()=>{if(document.hidden){this.reset();this.shortcut('Escape');}});
  }
}
