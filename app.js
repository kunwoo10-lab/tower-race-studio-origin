import {preferences,updateTutorial} from './preferences.js';
import {BUILT_IN_COURSES, DIFFICULTY_META, bgmForCourse, MAX_FILE_BYTES, parseCourseFile, COLORS, MAX_QUESTIONS, clone, uid, blankQuestion, newCourse, validateCourse, cleanCourse, prepareCourseForRun, encodeCourse, decodeCourse, courseKey, formatTime, imageURL} from './courses.js';
import {CourseStore} from './course-store.js';
import {districts,mechanicTips} from './world.js';
import {TowerCore,DOUBLE_JUMP_COOLDOWN,GRIP_DURATION,GRIP_COOLDOWN,SHIELD_COOLDOWN} from './core.js';
import {TowerRenderer} from './renderer.js';
import {StickLayout} from './stick-layout.js';
import {LayoutEditor} from './layout-editor.js';
import {altitudeProgress,layerFor,LAYERS} from './atmosphere.js';
import {PlayerControls} from './controls.js';
import {CEREMONIES,getCeremony,isCeremonyUnlocked,unlockForCourse,canPlayEmoteAt} from './ceremonies.js';
import {spriteForMechanic} from './gimmicks.js';
import {rankingClient,difficultyForCourse,formatRankTime,sanitizeName,filterRankEntries} from './ranking.js';
import {isHellCourse,HELL_DISTRICTS} from './hell-config.js';
const $=id=>document.getElementById(id), make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const LEGACY='tower-studio-v1', PREFS='tower-race-prefs-v2';
let storage, idb, legacy, prefs;
try{storage=window.localStorage;legacy=JSON.parse(storage.getItem(LEGACY)||'null');prefs=JSON.parse(storage.getItem(PREFS)||'null');}catch{}
try{idb=window.indexedDB;}catch{}
const courseStore=new CourseStore(idb,storage);
const usable=c=>c&&typeof c.title==='string'&&typeof c.id==='string'&&Array.isArray(c.questions)&&c.questions.length<=MAX_QUESTIONS&&c.questions.every(q=>q&&typeof q.prompt==='string'&&Array.isArray(q.options)&&q.options.length===3&&q.options.every(v=>typeof v==='string'));
const oldCourses=Array.isArray(legacy?.courses)?legacy.courses.filter(usable):[];
const loadedCourses=(await courseStore.load(oldCourses)).filter(usable).map(updateTutorial);
const byId=new Map(loadedCourses.map(c=>[c.id,c]));
const builtInIds=new Set(BUILT_IN_COURSES.map(c=>c.id));
const courses=[
  ...BUILT_IN_COURSES.map(c=>clone(c)),
  ...loadedCourses.filter(c=>!builtInIds.has(c.id)&&c.id!=='demo-tower-v1')
];
const db={...preferences(prefs||legacy||{}),active:(prefs||legacy)?.active,cameraDefaultThird:true,courses};
if(prefs&&!prefs.cameraDefaultThird)db.cameraMode='third';
if(!db.courses.some(c=>c.id===db.active))db.active=DIFFICULTY_META.easy.id;
function savePreferences(){
  try{const {courses,...settings}=db;storage.setItem(PREFS,JSON.stringify(settings));return true;}catch{return false;}
}
if((legacy&&courseStore.migrated)||(prefs&&!prefs.cameraDefaultThird)){if(savePreferences()&&legacy&&courseStore.migrated){try{storage.removeItem(LEGACY);}catch{}}}
legacy=prefs=null;
let storageError=false,shared=null,game=null,editingIndex=0,toastTimer,undoAction=null,lastHud=0,lastFrame=0;
let audio=null, layoutPreview=null, currentLayer=-1,leaveAction='',tipUntil=0,lastFinish=null,lastSubmittedId=null,leaveRankSubmitted=false;
const tipQueue=[];
const RANK_PROFILE_KEY='tower-race-rank-profile-v1';
const rankingView={entries:[],loading:false,reqId:0,difficulty:'all'};
function loadRankProfile(){try{const p=JSON.parse(localStorage.getItem(RANK_PROFILE_KEY)||'null');return{name:sanitizeName(p?.name||'')};}catch{return{name:''};}}
function saveRankProfile(name){try{localStorage.setItem(RANK_PROFILE_KEY,JSON.stringify({name}));}catch{}}
const explorers=[
  ['바람 탐험가',`공중에서 한 번 더 점프해요. (쿨타임 ${DOUBLE_JUMP_COOLDOWN}초)`,'더블 점프','wind'],
  ['균형 탐험가',`${GRIP_DURATION}초 동안 밀림을 60% 줄이고 발판 끝을 잡아요. (쿨타임 ${GRIP_COOLDOWN}초)`,'그립 보정','grip'],
  ['지혜 탐험가',`오답 하나를 지우고, 떨어지면 방패가 직전 발판으로 돌려보내요. (방패 쿨타임 ${SHIELD_COOLDOWN}초)`,'힌트·방패','shield']
];
const renderer=new TowerRenderer($('world'),$('software-world'),message=>{renderHome();if(message)toast(message);},$('sky-world'),$('sprite-world'));
renderer.pixel=db.graphicStyle==='pixel';renderer.preset=db.preset;renderer.resize();
const reservedButtons=()=>[...document.querySelectorAll('.hud-actions, .hud-progress, .hud-center, #jump-btn, #ability-btn, #emote-btn, #recall-question, #review-wrong')];
const layout=new StickLayout($('touch-pad'),db,reservedButtons);
const controls=new PlayerControls({area:$('look-area'),stick:$('touch-pad'),knob:$('joy-knob'),button:$('jump-btn'),abilityButton:$('ability-btn'),useAbility:activateAbility,
  layout,beforeInput:syncInput,getGame:()=>game,viewing:()=>renderer.touring,sensitivity:()=>db.sensitivity,reading:()=>!$('question-panel').hidden,shortcut:code=>{
    if(code==='Escape'){if(renderer.touring)showSummitResult();else pauseGame();}
    if(code==='KeyR'&&game?.mode==='normal')game.respawn('flag');
    if(code==='KeyT')toggleEmote();
    if(code==='KeyV')toggleCamera();
    if(code==='KeyM')$('sound-btn').click();
  }});
let lastTrack='',lastWrong=null;
const active=()=>shared||db.courses.find(c=>c.id===db.active)||db.courses[0];
const writing=new Map();
function persist(course=null){
  savePreferences();
  if(!course)return;
  const existing=writing.get(course.id);
  if(existing){existing.again=true;return existing.promise;}
  const job={again:false};writing.set(course.id,job);
  job.promise=(async()=>{
    let ok=true;
    do{
      job.again=false;
      try{
        await courseStore.save(course);ok=true;storageError=false;
        if(active().id===course.id)$('save-status').textContent='저장됨';
      }catch{
        ok=false;$('save-status').textContent='파일로 보관해 주세요';
        if(!storageError)toast('기기 저장 공간이 부족해요. 현재 코스는 플레이할 수 있어요. 콘텐츠 편집에서 파일로 저장해 주세요.',6000);
        storageError=true;
      }
    }while(job.again);
    writing.delete(course.id);return ok;
  })();
  return job.promise;
}
function toast(message,duration=3300,undo=null){clearTimeout(toastTimer);$('toast-text').textContent=message;$('toast-undo').hidden=!undo;undoAction=undo;$('toast').hidden=false;try{if(!$('toast').matches(':popover-open'))$('toast').showPopover();}catch{}toastTimer=setTimeout(()=>{try{$('toast').hidePopover();}catch{}$('toast').hidden=true;},duration);}
$('toast').setAttribute('popover','manual');$('toast-undo').onclick=()=>{if(undoAction)undoAction();undoAction=null;$('toast').hidden=true;try{$('toast').hidePopover();}catch{}};
function openDialog(id){const d=$(id);controls.reset();if(!d.open)d.showModal();}
function closeDialog(id){if($(id).open)$(id).close();}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeDialog(b.dataset.close));
function clearShared(){shared=null;if(location.hash.startsWith('#course='))history.replaceState(null,'',location.pathname+location.search);}
function renderSelect(select,current){select.replaceChildren();if(shared){const o=make('option','',shared.title+' · 공유받은 코스');o.value='__shared';select.append(o);}for(const c of db.courses){const o=make('option','',c.title||'제목 없는 코스');o.value=c.id;select.append(o);}select.value=shared?'__shared':current;}
function record(ruleset){try{const n=Number(localStorage.getItem(courseKey(active(),db.mode,ruleset)));return n>0&&Number.isFinite(n)?n:null;}catch{return null;}}
function renderCeremonyRow(){
  const c=getCeremony(db.ceremony);
  setText('ceremony-current',`${c.name} · ${db.unlockedCeremonies.length}/${CEREMONIES.length}`);
}
function renderCeremonyDialog(){
  setText('ceremony-progress',`해금됨 ${db.unlockedCeremonies.length} / ${CEREMONIES.length} · 코스를 클리어해 새 세리머니를 모아 보세요.`);
  $('ceremony-list').replaceChildren();
  for(const c of CEREMONIES){
    const unlocked=isCeremonyUnlocked(c.id,db.unlockedCeremonies),equipped=db.ceremony===c.id;
    const card=make('button','ceremony-card'+(equipped?' active':'')+(unlocked?'':' locked'));
    card.type='button';card.disabled=!unlocked;
    const head=make('div','ceremony-head'),title=make('b','',c.name);
    const badge=make('span','ceremony-badge',unlocked?(equipped?'장착 중':'장착하기'):'🔒 '+c.unlockLabel);
    head.append(title,badge);
    card.append(head,make('p','',c.summary));
    if(unlocked)card.onclick=()=>{
      db.ceremony=c.id;persist();renderCeremonyRow();renderCeremonyDialog();
      toast(`‘${c.name}’ 세리머니를 장착했어요.`,1800);
    };
    $('ceremony-list').append(card);
  }
}
$('ceremony-open').onclick=()=>{renderCeremonyDialog();openDialog('ceremony-dialog');};
function renderHome(){
  const c=active();$('character-detail').textContent=explorers[db.character][0]+' · '+explorers[db.character][1];renderCeremonyRow();renderer.course=c;renderer.character=db.character;renderer.dirty=true;document.title='타워 레이스 스튜디오';
  const diffEntry=shared?null:Object.entries(DIFFICULTY_META).find(([,m])=>m.id===c.id);
  $('course-kind').textContent=shared?'공유받은 코스':diffEntry?diffEntry[1].tag:'나의 코스';$('floor-badge').textContent=`${c.questions.length}층 코스`;
  $('course-description').textContent=c.description||'나만의 문제로 완성하는 점프 타워';
  document.querySelectorAll('[data-difficulty]').forEach(b=>{const selected=!shared&&DIFFICULTY_META[b.dataset.difficulty]?.id===c.id;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});
  document.querySelectorAll('[data-character]').forEach(b=>{const selected=Number(b.dataset.character)===db.character;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});
  document.querySelectorAll('[data-mode]').forEach(b=>{const selected=b.dataset.mode===db.mode;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});

  const errors=validateCourse(c);$('graphics-note').hidden=!renderer.note;$('graphics-note').textContent=renderer.note;$('start-btn').disabled=errors.length>0||!renderer.view;$('start-error').hidden=!errors.length;$('start-error').textContent=errors.length?'콘텐츠 편집에서 문제를 완성하면 출발할 수 있어요.':'';
  const best=record(),legacy=best?null:Math.min(record('manual-tower-v4')||Infinity,record(false)||Infinity,record(true)||Infinity);$('best-record').replaceChildren();const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href','#i-clock');icon.append(use);$('best-record').append(icon,document.createTextNode(best?`내 최고 기록 ${formatTime(best)} · ${db.mode==='normal'?'일반':'도전자'}`:Number.isFinite(legacy)?`이전 규칙 최고 기록 ${formatTime(legacy)}`:'첫 정상 기록을 만들어 보세요'));
  updateSoundButton();
}
document.querySelectorAll('[data-difficulty]').forEach(b=>b.onclick=()=>{const target=DIFFICULTY_META[b.dataset.difficulty]?.id;if(!target)return;clearShared();db.active=target;persist();renderHome();});
document.querySelectorAll('[data-character]').forEach(b=>b.onclick=()=>{db.character=Number(b.dataset.character);persist();renderHome();});
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{db.mode=b.dataset.mode;persist();renderHome();});

$('help-btn').onclick=()=>openDialog('help-dialog');
function displayCamera(){
  const third=db.cameraMode==='third';
  $('camera-caption').textContent=third?'3인칭':'1인칭';
  $('camera-btn').setAttribute('aria-label',third?'1인칭으로 전환':'3인칭으로 전환');
  $('camera-mode').value=db.cameraMode;$('distance-row').hidden=!third;
  $('camera-distance').value=db.distance;$('distance-value').textContent=db.distance.toFixed(2)+' m';
  $('camera-fov').value=db.fov;$('fov-value').textContent=db.fov+'°';
}
function applyCamera(){
  game?.setView(db);displayCamera();renderer.dirty=true;persist();
}
function toggleCamera(){db.cameraMode=db.cameraMode==='third'?'first':'third';applyCamera();}
$('camera-btn').onclick=toggleCamera;
$('camera-mode').onchange=e=>{db.cameraMode=e.target.value;applyCamera();};
$('camera-distance').oninput=e=>{db.distance=Number(e.target.value);applyCamera();};
$('camera-fov').oninput=e=>{db.fov=Number(e.target.value);applyCamera();};
const desktopMedia=matchMedia('(hover: hover) and (pointer: fine)');
function desktopEligible(){return desktopMedia.matches&&!(navigator.maxTouchPoints>0)&&!matchMedia('(any-pointer:coarse)').matches;}
function applyTouchUI(){
  const eligible=desktopEligible();$('hide-touch-row').hidden=!eligible;$('hide-touch').checked=eligible&&db.hideTouch;
  document.body.classList.toggle('hide-touch-ui',eligible&&db.hideTouch);
}
desktopMedia.addEventListener?.('change',applyTouchUI);
$('hide-touch').onchange=e=>{db.hideTouch=desktopEligible()&&e.target.checked;applyTouchUI();layout.measure();persist();};
$('graphic-preset').onchange=e=>{db.preset=e.target.value;renderer.preset=db.preset;renderer.scale=1;renderer.resetMeter();renderer.resize();persist();displayPerformance();};
function displayPerformance(){const s=renderer.stats();$('perf-mode').textContent=(db.preset==='tablet'?'태블릿 절전':'균형')+' · '+s.name;
  $('perf-resolution').textContent=s.width+' × '+s.height;$('perf-fps').textContent=s.fps===null?'플레이 후 확인':s.fps+' FPS';}
function showSettings(){
  displayCamera();$('stick-mode').value=db.stickMode;$('graphic-style').value=db.graphicStyle;displayStickHelp();
  applyTouchUI();$('graphic-preset').value=db.preset;updateSoundButton();$('look-sensitivity').value=db.sensitivity;$('sensitivity-value').textContent=db.sensitivity.toFixed(2)+'배';
  displayPerformance();openDialog('settings-dialog');
}
$('settings-btn').onclick=$('pause-settings').onclick=showSettings;
$('look-sensitivity').oninput=e=>{db.sensitivity=Number(e.target.value);$('sensitivity-value').textContent=db.sensitivity.toFixed(2)+'배';persist();};
function displayStickHelp(){
  const fixed=db.stickMode==='fixed';
  $('stick-mode-help').textContent=fixed?'위치를 편집해 양손이 편한 자리를 고르세요.':'왼쪽의 편한 곳을 누르고 엄지를 밀어 보세요.';
}
$('graphic-style').onchange=e=>{
  db.graphicStyle=e.target.value;renderer.pixel=db.graphicStyle==='pixel';
  renderer.dirty=true;persist();
};
$('stick-mode').onchange=e=>{
  controls.reset();db.stickMode=e.target.value;displayStickHelp();layout.measure();persist();
};
const layoutEditor=new LayoutEditor($('layout-dialog'),$('layout-stick'),layout,point=>{
  document.body.classList.remove('editing-layout');
  if(point){db.stickMode='fixed';db.stickPosition=point;persist();}
  if(!game){layoutPreview=null;$('game-hud').hidden=true;}
  layout.measure();renderer.dirty=true;
  if(game)openDialog('pause-dialog');
  showSettings();$('edit-layout').focus();
});
$('edit-layout').onclick=()=>{
  closeDialog('settings-dialog');closeDialog('pause-dialog');controls.reset();
  document.body.classList.add('editing-layout');
  if(!game){
    const c=active().questions.length?active():BUILT_IN_COURSES[0];
    layoutPreview=new TowerCore(c,db);layoutPreview.player.pitch=-.43;
    $('game-hud').hidden=false;
  }
  renderer.dirty=true;layoutEditor.open();
};
window.addEventListener('resize',()=>{layout.measure();layoutEditor.resize();});
let bgm=null,bgmTrack='';
const BGM_GAIN=.42;
function syncBgm(restart=false){
  const shouldPlay=Boolean(game&&game.status==='playing'&&db.sound&&db.volume>0&&!document.hidden);
  if(!shouldPlay){if(bgm&&!bgm.paused)bgm.pause();return;}
  const track=bgmForCourse(game.course);
  if(!bgm||bgmTrack!==track){
    if(bgm){bgm.pause();bgm.removeAttribute('src');bgm.load();}
    bgm=new Audio(track);bgm.loop=true;bgm.preload='metadata';bgmTrack=track;
  }else if(restart){try{bgm.currentTime=0;}catch{}}
  const duck=!$('question-panel').hidden?.65:1;
  bgm.volume=Math.max(0,Math.min(1,db.volume*BGM_GAIN*duck));
  if(bgm.paused)bgm.play().catch(()=>{});
}
function stopBgm(){if(!bgm)return;bgm.pause();try{bgm.currentTime=0;}catch{}}
document.addEventListener('visibilitychange',()=>syncBgm());
function initAudio(){if(!db.sound)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{db.sound=false;updateSoundButton();}}
function tone(type){if(!db.sound||db.volume<=0)return;initAudio();if(!audio)return;const notes=type==='jump'?[440]:type==='wrong'?[240,170]:type==='finish'?[523,659,784,1046]:type==='checkpoint'?[659,880]:[660,880,1046];const now=audio.currentTime;for(let i=0;i<notes.length;i++){const o=audio.createOscillator(),g=audio.createGain();o.type=type==='jump'?'sine':'triangle';o.frequency.value=notes[i];g.gain.setValueAtTime(.0001,now+i*.09);g.gain.exponentialRampToValueAtTime(Math.max(.00011,(type==='jump'?.055:.10)*db.volume),now+i*.09+.01);g.gain.exponentialRampToValueAtTime(.0001,now+i*.09+.17);o.connect(g).connect(audio.destination);o.start(now+i*.09);o.stop(now+i*.09+.19);}}
function updateSoundButton(){$('mute-audio').checked=!db.sound;$('game-volume').value=Math.round(db.volume*100);$('volume-value').textContent=Math.round(db.volume*100)+'%';$('sound-btn').setAttribute('aria-label',db.sound?'소리 끄기':'소리 켜기');$('sound-btn').setAttribute('aria-pressed',String(db.sound));$('sound-btn').querySelector('use').setAttribute('href',db.sound?'#i-sound':'#i-mute');syncBgm();}
$('sound-btn').onclick=()=>{db.sound=!db.sound;persist();updateSoundButton();if(db.sound){initAudio();tone('correct');}};

$('mute-audio').onchange=e=>{db.sound=!e.target.checked;updateSoundButton();persist();if(db.sound)tone('jump');};
$('game-volume').oninput=e=>{db.volume=Number(e.target.value)/100;updateSoundButton();persist();};
$('game-volume').onchange=()=>tone('jump');
function activateAbility(){
  if(!game||game.status!=='playing')return;
  if(!$('question-panel').hidden&&game.character!==2)return;
  if(!game.useAbility()){
    const n=game.character;
    if(n===0){
      const cd=Math.ceil(game.doubleJumpCooldown);
      if(game.isHell&&!game.abilityPolicy.allowed)toast('16~20층(자쿰 폐광)에서는 더블 점프가 봉인돼요!',2000);
      else if(game.isHell&&game.mintFloorRemaining<=0)toast('11~15층에서는 더블 점프를 한 층에 1번만 쓸 수 있어요.',2000);
      else if(cd>0)toast(`더블 점프 충전 중이에요. (${cd}초)`,1500);
      else if(game.player.grounded)toast('공중에서 점프나 특성 버튼을 눌러 사용해 보세요.',1800);
    }else if(n===1){
      const left=Math.ceil(game.gripRemaining),cd=Math.ceil(game.gripCooldown);
      if(game.isHell)toast('헬모드에서는 코랄 그립 보정(50%)이 항상 패시브로 유지돼요.',2000);
      else if(left>0)toast(`그립 보정이 작동 중이에요. (${left}초 남음)`,1500);
      else if(cd>0)toast(`그립 보정 충전 중이에요. (${cd}초)`,1500);
    }else if(n===2){
      if(game.isHell&&game.floor>=15){
        toast(game.hellFakePreviewUsed.has(game.floor)?'이 층의 가짜 발판 1초 미리보기를 이미 썼어요.':'가짜 발판 미리보기를 사용했어요.',1800);
      }else if(game.canAnswer){
        toast(game.eliminated.has(game.floor)?'이 층의 힌트를 이미 썼어요.':'정답 5개마다 힌트가 한 번 충전돼요.',2000);
      }
    }
  }
  updateHud();
}
function updateAbility(){
  const n=game.character,b=$('ability-btn'),f=explorers[n];
  const mintCd=Math.ceil(game.doubleJumpCooldown),gripLeft=Math.ceil(game.gripRemaining),gripCd=Math.ceil(game.gripCooldown);
  const shieldCd=Math.max(0,Math.ceil(game.shieldReadyAt-game.worldTime));
  $('ability-symbol').setAttribute('href','#i-'+f[3]);b.dataset.explorer=n;
  setText('ability-name',f[2]);
  let state,cooling=false,activeSkill=false;
  if(n===0){
    if(game.isHell){
      const policy=game.abilityPolicy;
      if(!policy.allowed){cooling=true;state='봉인 (16~20층)';}
      else if(game.mintFloorRemaining<=0){cooling=true;state='층당 1회 완료';}
      else{
        cooling=mintCd>0;
        const suffix=policy.cooldownMult>1?' (1.5배)':Number.isFinite(policy.maxUsesPerFloor)?' (층당 1회)':'';
        state=mintCd?`${mintCd}초${suffix}`:game.player.grounded?`공중 1회${suffix}`:game.airCharge?'지금 사용':'착지 후 충전';
      }
    }else{
      cooling=mintCd>0;
      state=mintCd?mintCd+'초':game.player.grounded?'공중 1회':game.airCharge?'지금 사용':'착지 후 충전';
    }
  }else if(n===1){
    if(game.isHell){activeSkill=true;cooling=false;state='패시브 50%';}
    else{
      activeSkill=gripLeft>0;cooling=!activeSkill&&gripCd>0;
      state=activeSkill?'적용 '+gripLeft+'초':gripCd?gripCd+'초':'준비 완료';
    }
  }else{
    if(game.isHell){
      if(game.floor>=15){
        const used=game.hellFakePreviewUsed.has(game.floor);
        activeSkill=game.worldTime<game.hellFakePreviewUntil;
        cooling=used&&!activeSkill;
        state=activeSkill?'투시 중 1초':used?'미리보기 완료':'가짜 미리보기';
      }else{
        const kb=game.hellProjectileShieldUsed.has(game.floor)?'방어 사용됨':'넉백 방어 1회';
        cooling=!game.hintStock;
        state=(game.hintStock?'힌트 1':'힌트 0')+' · '+kb;
      }
    }else{
      cooling=shieldCd>0&&!game.hintStock;
      state=(game.hintStock?'힌트 1':'힌트 0')+' · '+(shieldCd?shieldCd+'초':'방패 준비');
    }
  }
  b.classList.toggle('cooling',cooling);b.classList.toggle('active-skill',activeSkill);
  const hellLilacActive=game.isHell&&n===2&&game.floor>=15;
  setText('ability-state',state);b.hidden=!$('question-panel').hidden&&n!==2&&!hellLilacActive;
  const hint=$('quiz-hint');hint.hidden=n!==2||(game.isHell&&game.floor>=15);hint.disabled=!game.canAnswer||!game.hintStock||game.eliminated.has(game.floor);
  if(n===2&&!(game.isHell&&game.floor>=15))hint.textContent=game.eliminated.has(game.floor)?'오답 1개 제외됨':game.hintStock?'힌트로 오답 1개 지우기':'힌트 충전 중';
}
$('quiz-hint').onclick=activateAbility;
function toggleEmote(){
  if(!game||game.status!=='playing'||!$('question-panel').hidden)return;
  if(game.emote){game.stopEmote();}
  else if(game.startEmote(db.ceremony)){tone('correct');}
  else toast('출발 광장·안전 광장·정상에서 서 있을 때 세리머니를 할 수 있어요.',2000);
  renderer.dirty=true;updateHud();
}
$('emote-btn').addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();toggleEmote();});
$('emote-btn').addEventListener('click',e=>{if(e.detail===0)toggleEmote();});
function renderSummitCeremonies(){
  const bar=$('summit-ceremonies');bar.replaceChildren();
  for(const c of CEREMONIES){
    if(!isCeremonyUnlocked(c.id,db.unlockedCeremonies))continue;
    const b=make('button','summit-ceremony-btn'+(db.ceremony===c.id?' active':''),c.name);
    b.type='button';
    b.onclick=()=>{
      db.ceremony=c.id;persist();renderCeremonyRow();
      game?.startEmote(c.id);renderSummitCeremonies();renderer.dirty=true;
    };
    bar.append(b);
  }
}
function updateMechanicTip(){
  if(!game||game.worldTime<tipUntil)return;
  const next=tipQueue.shift(),banner=$('mechanic-tip');
  banner.hidden=!next;
  if(next){
    banner.classList.remove('help','hazard');
    const file=spriteForMechanic(next.kind,game.floor),icon=$('mechanic-icon');
    icon.hidden=!file;
    if(file)icon.src='./assets/gimmicks/'+file;
    $('mechanic-text').textContent=next.text;
    tipUntil=game.worldTime+3.5;
  }
}
function gameEvent(type,data){
  if(type==='question')showQuestion(data);
  if(type==='question-hide'){$('question-panel').hidden=true;$('recall-question').hidden=true;syncBgm();}
  if(type==='jump'||type==='double-jump')tone('jump');
  if(type==='mechanic-tip'&&mechanicTips[data.kind]){tipQueue.push({kind:data.kind,text:mechanicTips[data.kind]});updateMechanicTip();}
  if(type==='gimmick-effect'&&data){
    const banner=$('mechanic-tip'),icon=$('mechanic-icon');
    banner.classList.toggle('help',data.kind==='help');
    banner.classList.toggle('hazard',data.kind==='hazard');
    if(data.file){icon.src='./assets/gimmicks/'+data.file;icon.hidden=false;}else icon.hidden=true;
    $('mechanic-text').textContent=data.message;
    banner.hidden=false;tipUntil=game.worldTime+2.6;
    tone(data.kind==='help'?'checkpoint':'wrong');
  }
  if(type==='hint'){const choice=$('question-options').children[data.index];if(choice){choice.disabled=true;choice.hidden=true;}toast('힌트! 오답 보기 하나를 지웠어요.',1800);}
  if(type==='shield'){controls.reset();toast('안전 방패! 직전 발판으로 돌아왔어요.',2400);}
  if(type==='hell-fake-preview'){tone('checkpoint');toast('라일락 투시! 1초 동안 가짜 발판을 구분할 수 있어요.',1800);}
  if(type==='hell-knockback-shield'){tone('checkpoint');toast('라일락 방패! 투사체 넉백을 1회 막았어요.',1800);}
  if(type==='hell-fake-rule'){toast(`${data.floor+1}층 가짜 발판 규칙: ${data.rule.label}`,3400);}
  if(type==='hell-fake-fall'){tone('wrong');toast('가짜 발판이 붕괴됐어요! 지정 문양 발판을 밟으세요.',1900);}
  if(type==='hell-hit'){
    tone('wrong');
    const hitLabels={
      slow:'투사체에 맞았어요! 1초 무적이 적용돼요.',
      fast:'고속 투사체에 맞았어요! 1초 무적이 적용돼요.',
      cross_x:'교차 투사체에 맞았어요! 1초 무적이 적용돼요.',
      cross_z:'교차 투사체에 맞았어요! 1초 무적이 적용돼요.',
      vertical:'수직 투사체에 맞았어요! 1초 무적이 적용돼요.',
      rockfall:'천장 낙석에 맞았어요! 붉은 원 예고를 확인하세요.',
      electric:'바닥 전기에 감전됐어요! 붉은 예고 후 뛰어넘으세요.',
      poison:'독가스에 닿았어요! 주기를 보고 피하세요.',
      beam_saw:'회전 톱날에 닿았어요! 점프로 뛰어넘으세요.',
      beam_laser:'회전 레이저 빔에 닿았어요! 각도를 맞춰 건너세요.'
    };
    toast(hitLabels[data.subtype]||'함정에 닿았어요! 1초 무적이 적용돼요.',1600);
  }
  if(type==='hell-trap-fall'){controls.reset();tone('wrong');toast(`함정 구멍에 빠져 ${data.toFloor+1}층 초입으로 이동했어요!`,2800);updateHud();}
  if(type==='grip-start'){tone('checkpoint');toast(`그립 보정 발동! ${data.duration}초 동안 밀림이 줄고 발판 끝을 잡아요.`,2000);}
  if(type==='correct'){
    tone('correct');toast('정답! 문이 열렸어요. '+(data.question.explanation||'초록 징검다리로 직접 점프하세요.'),4500);
    $('look-area').focus({preventScroll:true});updateHud();
  }
  if(type==='wrong'){
    lastWrong=data;tone('wrong');toast('발판이 열렸어요! 아래를 보고 착지하세요. 정답은 '+(data.question.answer+1)+'번이에요.',4300);
    $('look-area').focus({preventScroll:true});updateHud();
  }
  if(type==='hit'){
    const labels={bird:'새가 스쳤어요!',piston:'피스톤에 밀렸어요!',ram:'왕복 블록에 밀렸어요!',spinner:'회전 막대에 닿았어요!'};
    toast(labels[data.kind]+' 발밑을 확인하세요.',1450);
  }
  if(type==='checkpoint'){tone('checkpoint');toast(`초록 깃발 저장! 이제 ${data.floor+1}층에서 다시 시작해요.`,3000);}
  if(type==='fall'){controls.reset();toast(db.mode==='challenge'?'출발 광장으로 돌아왔어요. 다시 도전해 봐요!':`${data.floor+1}층 깃발로 돌아왔어요. 다시 올라가 볼까요?`,2800);}
  if(type==='floor'){
    lastTrack='';
    const st=game.stage,first=st.pads.find(b=>mechanicTips[b.kind]||b.kind.startsWith('beat'));
    if(first)game.tip(first.kind);updateHud();
  }
  if(type==='finish')finishGame(data);
}
function startGame(){
  const errors=validateCourse(active());if(errors.length){toast(errors[0]);return;}
  for(const d of document.querySelectorAll('dialog[open]'))d.close();controls.reset();
  lastWrong=null;lastFinish=null;leaveRankSubmitted=false;currentLayer=-1;tipUntil=0;tipQueue.length=0;$('mechanic-tip').hidden=true;$('mechanic-tip').classList.remove('help','hazard');
  $('question-panel').hidden=$('recall-question').hidden=$('summit-ceremonies').hidden=true;renderer.touring=false;game=new TowerCore(shared?cleanCourse(active()):prepareCourseForRun(active()),db,gameEvent);displayCamera();game.start();
  renderer.course=game.course;$('home-screen').hidden=true;$('site-header').hidden=true;$('game-hud').hidden=false;$('look-area').hidden=false;document.body.classList.add('playing');
  $('hud-title').textContent=game.course.title;$('hud-total').textContent=game.course.questions.length;$('checkpoint-btn').hidden=game.mode==='challenge';
  $('floor-track').replaceChildren();for(let i=0;i<game.course.questions.length;i++){const n=make('span','floor-tick');n.title=`${i+1}층`;$('floor-track').append(n);}
  initAudio();syncBgm(true);displayStickHelp();lastTrack='';updateHud();layout.measure();$('look-area').focus({preventScroll:true});
}
function goHome(){
  for(const d of document.querySelectorAll('dialog[open]'))d.close();controls.reset();game?.stopEmote();game=null;stopBgm();lastWrong=null;$('review-wrong').hidden=true;
  $('home-screen').hidden=false;$('site-header').hidden=false;$('look-area').hidden=$('game-hud').hidden=$('question-panel').hidden=$('recall-question').hidden=$('summit-ceremonies').hidden=true;
  renderer.touring=false;$('question-image').removeAttribute('src');document.body.classList.remove('playing','summit-walk');$('summit-result').hidden=true;renderHome();
}
$('start-btn').onclick=startGame;
$('walk-answer').onclick=()=>{$('question-panel').hidden=true;$('recall-question').hidden=false;syncBgm();$('look-area').focus({preventScroll:true});};
$('recall-question').onclick=()=>{if(game?.questionVisible){controls.reset();$('question-panel').hidden=false;$('recall-question').hidden=true;syncBgm();}};
function showQuestion({question:q,floor}){
  controls.reset();game.player.vx=game.player.vz=0;$('recall-question').hidden=true;
  $('question-floor').textContent=`${floor+1}층 문제${q.category?' · '+q.category:''}`;$('question-title').textContent=q.prompt;
  const img=$('question-image');img.hidden=!q.image;$('image-message').hidden=true;img.onerror=null;
  if(q.image){img.decoding='async';img.referrerPolicy='no-referrer';img.onerror=()=>{img.hidden=true;$('image-message').hidden=false;};img.src=q.image;}else img.removeAttribute('src');
  $('question-options').replaceChildren();q.options.forEach((text,i)=>{const b=make('button','answer-btn');b.style.setProperty('--answer-color',COLORS[i]);b.append(make('span','',String(i+1)),make('span','',text));b.onclick=()=>game?.answer(i);$('question-options').append(b);});$('question-panel').hidden=false;syncBgm();
}
function setText(id,value){const el=$(id),s=String(value);if(el.textContent!==s)el.textContent=s;}
function updateHud(){
  if(!game)return;
  updateMechanicTip();updateAbility();setText('hud-district',isHellCourse(game.course)?HELL_DISTRICTS[game.stage.band]:districts[game.stage.band]);setText('hud-floor',game.floor+1);setText('hud-category',game.question.category||'나의 점프 타워');setText('hud-time',formatTime(game.elapsed));setText('hud-correct',game.solved.size);
  currentLayer=layerFor(altitudeProgress(game.player.y,game.stages.length),currentLayer,game.player.grounded);
  setText('hud-layer',LAYERS[currentLayer]);
  const key=game.floor+'/'+game.solved.size;
  if(key!==lastTrack){lastTrack=key;Array.from($('floor-track').children).forEach((n,i)=>{n.classList.toggle('done',game.solved.has(i));n.classList.toggle('current',i===game.floor);});}
  $('review-wrong').hidden=!lastWrong||!game.player.grounded||game.questionVisible||game.status!=='playing';
  const emoteBtn=$('emote-btn'),showEmote=game.status==='playing'&&!renderer.touring&&$('question-panel').hidden&&(!!game.emote||canPlayEmoteAt(game));
  emoteBtn.hidden=!showEmote;emoteBtn.classList.toggle('active',Boolean(game.emote));
  emoteBtn.querySelector('span').textContent=game.emote?'그만하기':'세리머니';
  $('jump-btn').disabled=game.status!=='playing';
  const cpBtn=$('checkpoint-btn'),cpText=`${game.checkpoint+1}층 깃발로 돌아가기`;
  if(cpBtn.title!==cpText){cpBtn.title=cpText;cpBtn.setAttribute('aria-label',cpText);}
  const eliminated=game.eliminated.get(game.floor);Array.from($('question-options').children).forEach((b,i)=>{b.hidden=eliminated===i;b.disabled=!game.canAnswer||b.hidden;});
}
function pauseGame(){if(game?.pause()){syncBgm();openDialog('pause-dialog');}}
function resumeGame(){closeDialog('pause-dialog');game?.resume();syncBgm();renderer.last=renderer.next=0;$('look-area').focus({preventScroll:true});}
$('pause-btn').onclick=pauseGame;$('resume-btn').onclick=resumeGame;$('pause-home-btn').onclick=()=>askLeave('home');$('pause-restart-btn').onclick=()=>askLeave('restart');
function askLeave(action){
  leaveAction=action;leaveRankSubmitted=false;
  $('leave-title').textContent=action==='restart'?'1층부터 다시 시작할까요?':'처음 화면으로 돌아갈까요?';
  $('confirm-leave').textContent=action==='restart'?'다시 시작':'처음 화면으로';
  const diff=game&&game.mode==='challenge'?difficultyForCourse(game.course):null;
  const form=$('leave-rank-form'),statusEl=$('leave-rank-status'),btn=$('leave-rank-submit');
  if(diff&&game.status!=='won'){
    form.hidden=false;
    $('leave-rank-name').value=loadRankProfile().name;
    $('leave-rank-summary').textContent=`${DIFFICULTY_META[diff].label} · 현재 ${game.floor+1}층 · ${formatRankTime(game.elapsed*1000)}`;
    btn.disabled=false;btn.querySelector('span').textContent='현재 위치 랭킹 등록';
    statusEl.classList.remove('err');statusEl.hidden=true;statusEl.textContent='';
  }else form.hidden=true;
  openDialog('leave-dialog');
}
$('leave-rank-form').onsubmit=async e=>{
  e.preventDefault();
  if(!game||game.mode!=='challenge'||leaveRankSubmitted)return;
  const diff=difficultyForCourse(game.course);
  if(!diff)return;
  const name=sanitizeName($('leave-rank-name').value);
  const btn=$('leave-rank-submit'),statusEl=$('leave-rank-status');
  $('leave-rank-name').value=name;
  if(!name){
    statusEl.classList.add('err');statusEl.textContent='이름 또는 닉네임을 입력해 주세요.';statusEl.hidden=false;
    $('leave-rank-name').focus();return;
  }
  saveRankProfile(name);
  btn.disabled=true;btn.querySelector('span').textContent='등록 중...';
  statusEl.classList.remove('err');statusEl.hidden=true;
  try{
    const reached=game.floor+1;
    const created=await rankingClient.submit({
      name,difficulty:diff,mode:'challenge',floors:reached,cleared:false,
      elapsed:Math.max(1,game.elapsed),wrong:game.wrong,falls:game.falls,character:game.character
    });
    leaveRankSubmitted=true;lastSubmittedId=created.id;
    btn.querySelector('span').textContent='현재 위치 등록 완료';
    let placeMsg=`${reached}층 기록을 랭킹에 등록했어요!`;
    try{
      const all=await rankingClient.listAll();
      const idx=all.findIndex(item=>item.id===created.id);
      if(idx>=0)placeMsg=`${reached}층 기록을 랭킹에 등록했어요! 현재 전체 ${idx+1}위예요.`;
    }catch{}
    statusEl.textContent=placeMsg;statusEl.hidden=false;
    toast(`${reached}층 기록을 랭킹에 등록했어요!`);
  }catch(error){
    btn.disabled=false;btn.querySelector('span').textContent='현재 위치 랭킹 등록';
    statusEl.classList.add('err');statusEl.textContent=error?.message||'랭킹 등록에 실패했어요.';statusEl.hidden=false;
  }
};
$('confirm-leave').onclick=()=>{closeDialog('leave-dialog');if(leaveAction==='restart')startGame();else goHome();};
$('pause-dialog').addEventListener('cancel',e=>{e.preventDefault();resumeGame();});
$('checkpoint-btn').onclick=()=>game?.respawn('flag');
$('review-wrong').onclick=()=>{
  if(!lastWrong||!game?.pause())return;
  syncBgm();
  const q=lastWrong.question;
  $('wrong-answer').textContent=(q.answer+1)+'번 · '+q.options[q.answer];
  $('wrong-explanation').textContent=q.explanation||q.prompt;
  $('wrong-destination').textContent=(lastWrong.floor+1)+'층에서 푼 문제예요.';
  openDialog('wrong-dialog');
};
$('retry-btn').onclick=()=>closeDialog('wrong-dialog');
$('wrong-dialog').addEventListener('close',()=>{
  if(game?.status==='paused'&&!$('pause-dialog').open){game.resume();syncBgm();renderer.last=renderer.next=0;}
});
function finishGame(stats){
  let prev=null,isBest=false;try{const key=courseKey(game.course,game.mode);const n=Number(localStorage.getItem(key));prev=n>0&&Number.isFinite(n)?n:null;isBest=prev===null||stats.elapsed<prev;if(isBest)localStorage.setItem(key,String(stats.elapsed));}catch{}
  const {unlocked,newlyUnlocked}=unlockForCourse(game.course.id,db.unlockedCeremonies);
  const banner=$('unlock-banner');
  if(newlyUnlocked.length){
    db.unlockedCeremonies=unlocked;db.ceremony=newlyUnlocked[0].id;persist();
    banner.textContent=`✦ 새 세리머니 해금! ${newlyUnlocked.map(c=>c.name).join(' · ')}`;
    banner.hidden=false;
  }else banner.hidden=true;
  $('result-course').textContent=game.course.title;$('result-time').textContent=formatTime(stats.elapsed);$('result-correct').textContent=`${stats.correct}/${stats.total}`;$('result-wrong').textContent=`${stats.wrong}번`;$('result-falls').textContent=`${stats.falls}번`;$('new-record').hidden=!isBest;$('result-best').textContent=`이 기기의 최고 기록 ${formatTime(isBest?stats.elapsed:prev??stats.elapsed)} · ${game.mode==='normal'?'일반':'도전자'}`;
  const difficulty=difficultyForCourse(game.course);
  lastFinish={difficulty,mode:game.mode,floors:game.stages.length,cleared:true,elapsed:stats.elapsed,wrong:stats.wrong,falls:stats.falls,character:game.character,submitted:false};
  const profile=loadRankProfile();
  $('rank-name').value=profile.name;
  const submitBtn=$('rank-submit-btn'),rankStatus=$('rank-status');
  rankStatus.classList.remove('err');
  if(difficulty&&game.mode==='challenge'){
    $('rank-inputs').hidden=false;submitBtn.hidden=false;submitBtn.disabled=false;
    submitBtn.querySelector('span').textContent='랭킹 등록하기';
    rankStatus.hidden=true;rankStatus.textContent='';
  }else{
    $('rank-inputs').hidden=true;submitBtn.hidden=true;
    rankStatus.textContent=difficulty?'랭킹은 도전자 모드에서만 등록할 수 있어요.':'이지·노말·하드·헬 기본 코스에서 랭킹을 등록할 수 있어요.';
    rankStatus.hidden=false;
  }
  stopBgm();tone('finish');openDialog('result-dialog');
}
$('rank-form').onsubmit=async e=>{
  e.preventDefault();
  if(!lastFinish||!lastFinish.difficulty||lastFinish.mode!=='challenge'||lastFinish.submitted)return;
  const name=sanitizeName($('rank-name').value);
  const submitBtn=$('rank-submit-btn'),rankStatus=$('rank-status');
  $('rank-name').value=name;
  if(!name){
    rankStatus.classList.add('err');rankStatus.textContent='이름 또는 닉네임을 입력해 주세요.';rankStatus.hidden=false;
    $('rank-name').focus();return;
  }
  saveRankProfile(name);
  submitBtn.disabled=true;submitBtn.querySelector('span').textContent='등록 중...';
  rankStatus.classList.remove('err');rankStatus.hidden=true;
  try{
    const created=await rankingClient.submit({
      name,difficulty:lastFinish.difficulty,mode:'challenge',
      floors:lastFinish.floors,cleared:true,
      elapsed:lastFinish.elapsed,wrong:lastFinish.wrong,falls:lastFinish.falls,character:lastFinish.character
    });
    lastFinish.submitted=true;lastSubmittedId=created.id;
    submitBtn.querySelector('span').textContent='랭킹 등록 완료';
    let placeMsg='랭킹에 등록했어요!';
    try{
      const all=await rankingClient.listAll();
      const idx=all.findIndex(item=>item.id===created.id);
      if(idx>=0)placeMsg=`랭킹에 등록했어요! 현재 전체 ${idx+1}위예요.`;
    }catch{}
    rankStatus.textContent=placeMsg;rankStatus.hidden=false;
    toast('랭킹에 기록을 등록했어요!');
  }catch(error){
    submitBtn.disabled=false;submitBtn.querySelector('span').textContent='랭킹 등록하기';
    rankStatus.classList.add('err');rankStatus.textContent=error?.message||'랭킹 등록에 실패했어요.';rankStatus.hidden=false;
  }
};
function renderRankingList(){
  const list=$('ranking-list'),stateEl=$('ranking-state');
  list.replaceChildren();
  if(rankingView.loading)return;
  const rows=filterRankEntries(rankingView.entries,{mode:'challenge',difficulty:rankingView.difficulty}).slice(0,50);
  if(!rows.length){
    stateEl.textContent=rankingView.difficulty==='hell'?'아직 등록된 헬모드 기록이 없어요. 첫 번째 도전자 1등에 도전해 보세요!':'아직 등록된 기록이 없어요. 첫 번째 1등에 도전해 보세요!';stateEl.hidden=false;return;
  }
  stateEl.hidden=true;
  rows.forEach((entry,i)=>{
    const rank=i+1,li=make('li','rank-row'+(entry.id&&entry.id===lastSubmittedId?' mine':''));
    const badge=make('span','rank-badge'+(rank<=3?' top'+rank:''),String(rank));
    const main=make('div','rank-main'),nameLine=make('div','rank-name-line');
    const dot=make('span',`rank-dot dot-${entry.character}`);dot.title=explorers[entry.character]?.[0]||'탐험가';
    const diffLabel=DIFFICULTY_META[entry.difficulty]?.label||'';
    nameLine.append(dot,make('span','rank-name',entry.name));
    if(diffLabel)nameLine.append(make('span',`rank-diff-tag diff-${entry.difficulty}`,diffLabel));
    main.append(nameLine);
    const right=make('div','rank-right');
    const topStat=make('span','rank-time');
    const floorTag=make('span','rank-floor'+(entry.cleared?'':' mid'),`${entry.floors}층 ${entry.cleared?'완주':'도달'}`);
    topStat.append(floorTag,document.createTextNode(formatRankTime(entry.timeMs)));
    right.append(topStat,make('span','rank-meta',`오답 ${entry.wrong} · 추락 ${entry.falls}`));
    li.append(badge,main,right);
    list.append(li);
  });
}
async function loadRanking(){
  const reqId=++rankingView.reqId;
  rankingView.loading=true;
  $('ranking-list').replaceChildren();
  $('ranking-state').textContent='랭킹을 불러오는 중...';$('ranking-state').hidden=false;
  try{
    const entries=await rankingClient.listAll();
    if(reqId!==rankingView.reqId)return;
    rankingView.entries=entries;rankingView.loading=false;
    renderRankingList();
  }catch(error){
    if(reqId!==rankingView.reqId)return;
    rankingView.entries=[];rankingView.loading=false;
    $('ranking-state').textContent=error?.message||'랭킹을 불러오지 못했어요.';$('ranking-state').hidden=false;
  }
}
function openRanking(){
  openDialog('ranking-dialog');loadRanking();
}
$('ranking-btn').onclick=openRanking;
$('result-ranking-btn').onclick=openRanking;
$('ranking-refresh').onclick=loadRanking;
$('ranking-tabs')?.addEventListener('click',e=>{
  const tab=e.target.closest('.rank-tab');
  if(!tab)return;
  rankingView.difficulty=tab.dataset.diff||'all';
  $('ranking-tabs').querySelectorAll('.rank-tab').forEach(btn=>{
    const active=btn===tab;
    btn.classList.toggle('active',active);
    btn.setAttribute('aria-selected',String(active));
  });
  renderRankingList();
});
function showSummitResult(){
  renderer.touring=false;game?.stopEmote();document.body.classList.remove('summit-walk');$('summit-result').hidden=true;$('summit-ceremonies').hidden=true;openDialog('result-dialog');
}
$('summit-view').onclick=()=>{
  closeDialog('result-dialog');controls.reset();renderer.touring=renderer.dirty=true;
  document.body.classList.add('summit-walk');$('summit-result').hidden=false;
  game?.startEmote(db.ceremony);renderSummitCeremonies();$('summit-ceremonies').hidden=false;
  $('look-area').focus();
};
$('summit-result').onclick=showSummitResult;
$('replay-btn').onclick=startGame;$('result-home-btn').onclick=goHome;$('result-dialog').addEventListener('cancel',e=>{e.preventDefault();goHome();});
function ensureEditable(){if(shared){const c=clone(shared);c.id=uid();db.courses.push(c);db.active=c.id;clearShared();persist(c);toast('공유받은 코스를 나의 코스로 가져왔어요.');}}
function openEditor(){ensureEditable();editingIndex=0;renderEditor();openDialog('editor-dialog');}
$('editor-close').onclick=()=>closeDialog('editor-dialog');$('editor-dialog').addEventListener('close',renderHome);
function listQuestions(){
  const c=active();$('editor-count').textContent=`${c.questions.length}개`;$('question-list').replaceChildren();
  c.questions.forEach((q,i)=>{const b=make('button',i===editingIndex?'active':'');if(!q.prompt.trim()||q.options.some(x=>!x.trim()))b.classList.add('invalid');b.append(make('span','',String(i+1)),make('span','',q.prompt||'질문을 입력하세요'));b.setAttribute('aria-label',`${i+1}층 문제 편집: ${q.prompt||'빈 문제'}`);b.onclick=()=>{editingIndex=i;listQuestions();renderQuestionForm();};$('question-list').append(b);});
  $('add-question').disabled=c.questions.length>=MAX_QUESTIONS;$('duplicate-question').disabled=c.questions.length>=MAX_QUESTIONS;
}
function renderEditor(){const c=active();renderSelect($('editor-course'),db.active);$('course-title').value=c.title;$('course-desc').value=c.description||'';$('checkpoint-every').value=c.checkpointEvery;$('editor-errors').hidden=true;listQuestions();renderQuestionForm();}
const optionInputs=[],answerRadios=[];
for(let i=0;i<3;i++){
  const row=make('label','option-field'),radio=document.createElement('input'),input=document.createElement('input');radio.type='radio';radio.name='correct-answer';radio.value=i;radio.setAttribute('aria-label',`보기 ${i+1}을 정답으로 선택`);input.type='text';input.maxLength=120;input.placeholder=`보기 ${i+1} 내용`;input.setAttribute('aria-label',`보기 ${i+1} 내용`);
  input.addEventListener('input',()=>{const q=active().questions[editingIndex];if(q){q.options[i]=input.value;saveEdits();}});radio.addEventListener('change',()=>{const q=active().questions[editingIndex];if(q){q.answer=i;saveEdits();}});row.append(radio,make('span','',String(i+1)),input);$('editor-options').append(row);optionInputs.push(input);answerRadios.push(radio);
}
function renderQuestionForm(){
  const c=active(),q=c.questions[editingIndex];$('question-form').hidden=!q;$('editor-empty').hidden=!!q;if(!q)return;
  $('editing-label').textContent=`${editingIndex+1}층 문제`;$('question-category').value=q.category||'';$('question-prompt').value=q.prompt;$('question-explanation').value=q.explanation||'';$('question-image-url').value=q.image||'';
  optionInputs.forEach((n,i)=>n.value=q.options[i]);answerRadios.forEach((n,i)=>n.checked=i===q.answer);imagePreview();
}
function saveEdits(){persist(active());listQuestions();renderHome();$('editor-errors').hidden=true;}
for(const [id,key] of [['course-title','title'],['course-desc','description']])$(id).oninput=()=>{active()[key]=$(id).value;saveEdits();renderSelect($('editor-course'),db.active);};
$('checkpoint-every').onchange=()=>{active().checkpointEvery=Number($('checkpoint-every').value);saveEdits();};
for(const [id,key] of [['question-category','category'],['question-prompt','prompt'],['question-explanation','explanation'],['question-image-url','image']])$(id).oninput=()=>{const q=active().questions[editingIndex];if(q){q[key]=$(id).value;saveEdits();if(key==='image')imagePreview();}};
function imagePreview(){const q=active().questions[editingIndex],img=$('editor-image-preview'),url=imageURL(q?.image);img.hidden=!url;if(url){img.referrerPolicy='no-referrer';img.src=url;img.onerror=()=>img.hidden=true;}else img.removeAttribute('src');}
$('editor-course').onchange=e=>{clearShared();db.active=e.target.value;editingIndex=0;persist();renderEditor();renderHome();};
$('new-course').onclick=()=>{const c=newCourse();db.courses.push(c);db.active=c.id;editingIndex=0;persist(c);renderEditor();renderHome();$('course-title').focus();$('course-title').select();};
$('add-question').onclick=()=>{const c=active();if(c.questions.length>=MAX_QUESTIONS)return;c.questions.push(blankQuestion());editingIndex=c.questions.length-1;persist(c);listQuestions();renderQuestionForm();renderHome();$('question-prompt').focus();};
$('duplicate-question').onclick=()=>{const c=active();if(!c.questions[editingIndex]||c.questions.length>=MAX_QUESTIONS)return;const q=clone(c.questions[editingIndex]);q.id=uid();c.questions.splice(editingIndex+1,0,q);editingIndex++;persist(c);listQuestions();renderQuestionForm();renderHome();};
$('delete-question').onclick=()=>{const c=active(),i=editingIndex,q=c.questions.splice(i,1)[0];editingIndex=Math.max(0,Math.min(i,c.questions.length-1));persist(c);listQuestions();renderQuestionForm();renderHome();toast('문제를 삭제했어요.',6000,()=>{c.questions.splice(i,0,q);editingIndex=i;persist(c);listQuestions();renderQuestionForm();renderHome();});};
function checkedCourse(){const errors=validateCourse(active());if(errors.length){$('editor-errors').hidden=false;$('editor-errors').replaceChildren(...errors.slice(0,5).map(t=>make('div','',t)));$('editor-errors').scrollIntoView({block:'nearest',behavior:'smooth'});toast(errors[0],4000);return null;}return cleanCourse(active());}
$('export-course').onclick=()=>{const c=checkedCourse();if(!c)return;const blob=new Blob([JSON.stringify(c,null,2)],{type:'application/json;charset=utf-8'}),u=URL.createObjectURL(blob),a=make('a');a.href=u;a.download=(c.title.replace(/[^\p{L}\p{N}_-]/gu,'_')||'tower-course')+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('코스 파일을 저장했어요. 다른 기기에서 불러올 수 있어요.');};
$('import-home').onclick=$('import-editor').onclick=()=>{$('course-file').value='';$('course-file').click();};
$('import-play').onclick=startGame;
$('course-file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  let c;
  try{
    if(file.size>MAX_FILE_BYTES)throw new Error('코스 파일이 64MB를 넘어요. 문제 그림의 크기를 줄여 주세요.');
    c=updateTutorial(parseCourseFile(await file.text()));
  }catch(error){
    $('import-title').textContent='코스를 불러오지 못했어요';$('import-message').textContent=error.message;
    $('import-play').hidden=true;openDialog('import-dialog');return;
  }
  c.id=uid();clearShared();db.courses.push(c);db.active=c.id;editingIndex=0;
  const saved=await persist(c);
  closeDialog('editor-dialog');renderHome();
  $('import-title').textContent=c.title;
  $('import-message').textContent=c.questions.length+'층 코스를 불러왔어요. '+(saved?'이 기기에 저장했어요.':'기기 저장 공간이 부족해요. 원본 파일을 보관해 주세요.');
  $('import-play').hidden=false;openDialog('import-dialog');
};
$('question-image-file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;const q=active().questions[editingIndex];
  if(file.size>MAX_FILE_BYTES*.74){toast('이미지 크기를 줄인 뒤 다시 골라 주세요.');return;}
  const reader=new FileReader();reader.onload=()=>{if(!imageURL(reader.result)){toast('PNG·WebP·JPEG 이미지인지 확인해 주세요.');return;}
    if(q!==active().questions[editingIndex])return;
    q.image=reader.result;renderQuestionForm();saveEdits();};
  reader.onerror=()=>toast('이미지 파일을 읽지 못했어요.');reader.readAsDataURL(file);e.target.value='';
};
$('share-course').onclick=async()=>{const c=checkedCourse();if(!c)return;const b=$('share-course');b.disabled=true;try{const encoded=await encodeCourse(c),url=new URL(location.origin+location.pathname);url.hash='course='+encoded;$('share-url').value=url.href;openDialog('share-dialog');}catch(error){toast('공유 링크를 만들지 못했어요. '+error.message,5000);}finally{b.disabled=false;}};
$('copy-link').onclick=async()=>{try{await navigator.clipboard.writeText($('share-url').value);$('copy-link').textContent='복사했어요';setTimeout(()=>$('copy-link').textContent='링크 복사',2000);}catch{$('share-url').focus();$('share-url').select();toast('링크를 선택했어요. 복사해서 전달해 주세요.',4000);}};

function syncInput(event){
  if(game?.status!=='playing')return;
  const now=performance.now();
  const time=event.timeStamp>0&&event.timeStamp<=now?event.timeStamp:now;
  game.advanceTo(time,controls.input());
  if(renderer.last&&now-renderer.last>100){
    renderer.render(now,game);
    updateHud();lastHud=now;
  }
}
function frame(time){
  const dt=lastFrame?Math.min(.1,Math.max(0,(time-lastFrame)/1000)):0;lastFrame=time;
  if(game){
    if(game.status==='won'&&renderer.touring)game.tickEmote(dt);
    game.advanceTo(time,controls.input());
    if(time-lastHud>110){lastHud=time;updateHud();}
  }
  renderer.render(time,game||layoutPreview);requestAnimationFrame(frame);
}
applyTouchUI();renderHome();requestAnimationFrame(frame);
if(location.hash.startsWith('#course=')){
  try{shared=updateTutorial(await decodeCourse(location.hash.slice(8)));renderer.course=shared;renderHome();toast('공유받은 코스를 열었어요. 바로 타워를 올라 볼 수 있어요.');}catch(error){toast('공유 코스를 열지 못했어요. '+error.message,6500);}
}
if(storageError)toast('이 브라우저에서는 기기 저장을 사용할 수 없어요. 편집한 코스는 파일로 저장해 주세요.',5500);
