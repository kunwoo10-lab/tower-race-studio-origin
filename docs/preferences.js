import {clamp} from './world.js';
import {DEMO} from './courses.js';
import {normalizeUnlocked, normalizeCeremony} from './ceremonies.js';

// Only exact, original tutorial explanations are updated; edited teacher text is preserved.
const oldHints = new Map([
  ['demo-1','점프 도우미가 켜져 있으면 방향키 없이 점프만 눌러도 가까운 발판을 향해 뛰어요.'],
  ['demo-2','정답 버튼을 누르면 그 발판으로 점프해요. 정답을 맞히면 다음 층으로 올라가요.'],
  ['demo-3','초록 깃발은 중간 저장 지점이에요. 새 깃발에 도착하면 돌아올 위치가 바뀌어요.'],
  ['demo-5','발판의 움직임을 살피고, 가까이 왔을 때 건너 보세요. 점프 도우미도 사용할 수 있어요.']
]);
export function updateTutorial(course){
  if(course.id!==DEMO.id)return course;
  for(const q of course.questions){
    if(oldHints.has(q.id)&&q.explanation===oldHints.get(q.id)){
      const template=DEMO.questions.find(t=>t.id===q.id);
      if(q.prompt===template.prompt&&q.answer===template.answer&&JSON.stringify(q.options)===JSON.stringify(template.options))
        q.explanation=template.explanation;
    }
  }
  return course;
}
export function preferences(saved={}){
  const number=(value,fallback,lo,hi)=>clamp(Number(value)||fallback,lo,hi);
  const unlockedCeremonies=normalizeUnlocked(saved.unlockedCeremonies);
  const ceremony=normalizeCeremony(saved.ceremony,unlockedCeremonies);
  return {
    character:[0,1,2].includes(saved.character)?saved.character:0,
    mode:saved.mode==='challenge'?'challenge':'normal',sound:saved.sound===undefined?true:!!saved.sound,
    sensitivity:number(saved.sensitivity,1,.45,1.8),cameraMode:saved.cameraMode==='first'?'first':'third',
    fov:number(saved.fov,75,60,88),distance:number(saved.distance,3.55,2.2,4.8),
    preset:saved.preset==='balanced'?'balanced':'tablet',hideTouch:saved.hideTouch===true,
    volume:Number.isFinite(saved.volume)?clamp(saved.volume,0,1):.65,
    graphicStyle:saved.graphicStyle==='flat'?'flat':'pixel',
    stickMode:saved.stickMode==='fixed'?'fixed':'floating',
    stickPosition:saved.stickPosition&&['x','y'].every(k=>Number.isFinite(saved.stickPosition[k]))
      ?{x:clamp(saved.stickPosition.x,0,1),y:clamp(saved.stickPosition.y,0,1)}:null,
    unlockedCeremonies,
    ceremony
  };
}
