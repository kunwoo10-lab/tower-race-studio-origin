export function checkSimultaneous(controls,game,area,stick,button,fire){
  const passed=[];const check=(condition,label)=>{if(!condition)throw Error(label);passed.push(label);};
  const rect=stick.getBoundingClientRect(),ax=area.clientWidth*.68,ay=area.clientHeight*.4,sx=rect.left+rect.width*.5,sy=rect.top+rect.height*.18;
  const x0=game.player.x,z0=game.player.z,y0=game.player.y,yaw0=game.player.yaw;
  fire(stick,'pointerdown',11,sx,sy);fire(area,'pointerdown',22,ax,ay);fire(button,'pointerdown',33,ax+60,ay+80);fire(area,'pointermove',22,ax+35,ay+12);
  for(let i=0;i<18;i++)game.tick(1/120,controls.input());
  check(controls.roles.ids.stick===11&&controls.roles.ids.look===22&&controls.roles.ids.jump===33,'세 터치 구분');
  check(game.player.y>y0+.65&&Math.hypot(game.player.x-x0,game.player.z-z0)>.12&&game.player.yaw>yaw0+.1,'이동·회전·점프 동시 반영');
  const yaw=game.player.yaw;fire(stick,'pointermove',11,sx+12,sy);fire(button,'pointermove',33,ax-32,ay-20);
  check(game.player.yaw===yaw,'이동·점프 손가락과 시선 분리');
  fire(button,'pointercancel',33,ax,ay);check(controls.roles.ids.jump===null&&controls.roles.ids.look===22&&controls.input().forward>.4,'점프 취소 후 다른 입력 유지');
  fire(stick,'pointermove',11,-2,sy);check(!controls.input().forward&&!controls.input().side,'화면 밖 이동 해제');
  fire(area,'lostpointercapture',22,ax,ay);fire(area,'pointermove',22,ax+80,ay);check(controls.roles.ids.look===null&&game.player.yaw===yaw,'시선 캡처 해제');
  fire(stick,'pointerdown',44,sx,sy);window.dispatchEvent(new Event('blur'));check(!controls.input().forward,'창 전환 후 입력 해제');return passed;
}
