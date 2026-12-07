import {STEP,clamp} from './world.js';

function smooth(start,end,value){
  const t=clamp((value-start)/(end-start),0,1);
  return t*t*(3-2*t);
}
// Poses use the same interpolated clock as the player's rendered feet. Only a
// consumed jump input produces a lift pose; stepping off a ledge still braces.
export function jumpPose(game){
  const t=game.worldTime-STEP+clamp(game.accumulator,0,STEP);
  const sinceJump=t-game.jumpedAt,sinceLanding=t-game.landedAt;
  const release=game.landedAt>=game.jumpedAt?1-smooth(0,.17,sinceLanding):1;
  const lift=smooth(0,.095,sinceJump)*(1-smooth(.11,.38,sinceJump))*release;
  const tuck=smooth(.055,.28,sinceJump)*(1-smooth(.42,.70,sinceJump))*release;
  const down=game.player.grounded?game.landingSpeed:-game.player.vy;
  const brace=smooth(1.4,7.4,down)*(game.player.grounded?1-smooth(0,.19,sinceLanding):1);
  const compression=smooth(0,.065,sinceLanding)*(1-smooth(.065,.245,sinceLanding))*smooth(1.2,8,game.landingSpeed);
  return {lift,tuck,brace,compression};
}
