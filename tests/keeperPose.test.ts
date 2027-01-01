import {describe,it,expect,vi} from 'vitest';
import {BOWLING_STYLES,type BowlingStyle} from '../src/game/bowling';
import {WORD_LENGTHS,type WordLength} from '../src/game/words';
import {DELIVERY_PROFILES,deliveryTarget,deliveryFlight,bounceProgress} from '../src/ui/deliveryMotion';
import {keeperState,keeperBall,keeperOrigin,KEEPER_JOINTS,KEEPER_POST_MS,KEEPER_TIME_SCALE,RECEIVE_MS,keeperDurationDelta,type KeeperAction,type KeeperPose} from '../src/ui/keeperPose';
import {shotPresentation,SHOT_MOTION_SCALE} from '../src/ui/shotOverlay';
import {CROWD_REACTION_MS} from '../src/ui/crowdReaction';
vi.mock('phaser',()=>({default:{Scene:class {}}}));
import {StadiumScene} from '../src/scenes/StadiumScene';
const distance=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);
const actions=['leave','defend','edge'] as const;
const combination=BOWLING_STYLES.flatMap(style=>WORD_LENGTHS.flatMap(length=>actions.map(kind=>({style,length,kind}))));
describe('wicketkeeper poses',()=>{
  it.each(combination)('$style $length-letter $kind has smooth joint and ball positions',({style,length,kind})=>{
    const p=DELIVERY_PROFILES[style],contact=p.approachMs+p.flightMs,end=contact+KEEPER_POST_MS[kind];
    let previous=keeperState(length,style,0,kind),lastBall:{x:number;y:number}|undefined;
    for(let t=1;t<=end;t+=2){
      const state=keeperState(length,style,t,kind);
      for(const k of KEEPER_JOINTS){
        expect(Number.isFinite(state.p[k].x)&&Number.isFinite(state.p[k].y)).toBe(true);
        expect(distance(state.p[k],previous.p[k])).toBeLessThan(2);
      }
      const ball=t<p.approachMs?undefined:t<contact?deliveryFlight(style,(t-p.approachMs)/p.flightMs,deliveryTarget(length),length):keeperBall(length,style,kind,t-contact,state);
      if(ball&&lastBall)expect(distance(ball,lastBall)).toBeLessThan(3);
      if(state.held)expect(ball).toEqual(state.p.nh);
      if(kind==='defend')expect(state.held).toBe(false);
      previous=state;lastBall=ball;
    }
    if(kind!=='defend'){
      const secured=keeperState(length,style,contact+RECEIVE_MS,kind);
      expect(secured.held).toBe(true);
      expect(keeperState(length,style,contact+RECEIVE_MS-1,kind).held).toBe(false);
      expect(secured.p.nh.x).toBeGreaterThan(254);
      expect(keeperBall(length,style,kind,RECEIVE_MS,secured)).toEqual(secured.p.nh);
    }
  });
  it('stands back for pace; takes short deliveries higher and full ones lower',()=>{
    expect(keeperOrigin('spin')).toBeLessThan(keeperOrigin('medium'));
    expect(keeperOrigin('fast')).toBeGreaterThan(keeperOrigin('medium'));
    const contact=DELIVERY_PROFILES.medium.approachMs+DELIVERY_PROFILES.medium.flightMs;
    const take=(l:WordLength)=>keeperState(l,'medium',contact+RECEIVE_MS,'leave').p.nh.y;
    expect(take(4)).toBeLessThan(take(5));
    expect(take(5)).toBeLessThan(take(6));
    for(const length of WORD_LENGTHS){
      const release=DELIVERY_PROFILES.medium.approachMs;
      const bounce=release+DELIVERY_PROFILES.medium.flightMs*bounceProgress(length,deliveryTarget(length));
      expect(keeperState(length,'medium',bounce-1,'leave').p.sh.y).toBeCloseTo(keeperState(length,'medium',release,'leave').p.sh.y);
    }
    const edge=keeperState(5,'medium',contact+KEEPER_POST_MS.edge,'edge');
    expect(edge.p.nh.y).toBeLessThan(edge.p.head.y);
  });
  it.each(BOWLING_STYLES)('%s overlay finishes after the collection or catch celebration',style=>{
    const delivery=DELIVERY_PROFILES[style].approachMs+DELIVERY_PROFILES[style].flightMs;
    const leave=shotPresentation({outcome:'dot',runs:0},false,'defend',style);
    const edge=shotPresentation({outcome:'appeal',runs:0},true,'caught-behind',style);
    expect(leave.duration).toBeGreaterThan((delivery+KEEPER_POST_MS.leave*KEEPER_TIME_SCALE)*SHOT_MOTION_SCALE);
    expect(edge.duration).toBeGreaterThan((delivery+RECEIVE_MS*KEEPER_TIME_SCALE+CROWD_REACTION_MS)*SHOT_MOTION_SCALE);
    expect(keeperDurationDelta('caught-slip')).toBe(0);
  });
});
type Ball={setPosition(x:number,y:number):Ball;setVisible(v:boolean):Ball};
type Harness={activeLength:WordLength;animateKeeper(kind:KeeperAction,style:BowlingStyle,moveBall:boolean):void;drawKeeper(p:KeeperPose):void;ball:Ball;ballShadow:Ball;decideOut(visual:string):void;motion(config:{targets:{progress:number};onUpdate:()=>void;onComplete:()=>void}):void};
describe('keeper scene decisions',()=>{
  it.each(actions)('%s only calls caught behind after the ball reaches the glove',kind=>{
    const caption=vi.fn();
    const scene=new StadiumScene(undefined,caption) as unknown as Harness;
    scene.activeLength=5;let drawn:KeeperPose|undefined,lastBall={x:0,y:0};
    scene.drawKeeper=p=>{drawn=p;};
    const ball:Ball={setPosition(x,y){lastBall={x,y};return this;},setVisible(){return this;}};
    scene.ball=ball;scene.ballShadow={setPosition(){return this;},setVisible(){return this;}};
    const decisions:string[]=[];
    scene.decideOut=visual=>{expect(lastBall).toEqual({x:Math.round(drawn!.nh.x),y:Math.round(drawn!.nh.y)});decisions.push(visual);};
    scene.motion=config=>{
      config.targets.progress=(RECEIVE_MS-1)/KEEPER_POST_MS[kind];config.onUpdate();expect(decisions).toEqual([]);
      config.targets.progress=(RECEIVE_MS+1)/KEEPER_POST_MS[kind];config.onUpdate();expect(decisions).toEqual(kind==='edge'?['caught-behind']:[]);
      expect(caption).not.toHaveBeenCalled();
      config.targets.progress=1;config.onComplete();
    };
    scene.animateKeeper(kind,'medium',true);
    if(kind==='edge')expect(caption).not.toHaveBeenCalled();
    else expect(caption).toHaveBeenCalledExactlyOnceWith('DOT BALL',true);
    expect(decisions).toEqual(kind==='edge'?['caught-behind']:[]);
  });
});
