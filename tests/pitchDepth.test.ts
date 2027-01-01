import {describe,it,expect,vi} from 'vitest';
import {FIELD_FORMATIONS,FIELD_SETTINGS,type FieldSetting,type FieldPosition} from '../src/ui/fieldSettings';
vi.mock('phaser',()=>({default:{Scene:class {}}}));
import {StadiumScene} from '../src/scenes/StadiumScene';

class Layer {
  list:Layer[]=[];
  visible=true;
  constructor(public x=0,public y=0){}
  add(child:Layer|Layer[]){this.list.push(...(Array.isArray(child)?child:[child]));return this;}
  setVisible(visible:boolean){this.visible=visible;return this;}
  setScale(){return this;}
  setDepth(){return this;}
  setOrigin(){return this;}
  setPosition(x:number,y:number){this.x=x;this.y=y;return this;}
  clear(){return this;}
  fillStyle(){return this;}
  fillRect(){return this;}
  fillPoints(){return this;}
  lineStyle(){return this;}
  lineBetween(){return this;}
  beginPath(){return this;}
  moveTo(){return this;}
  lineTo(){return this;}
  strokePath(){return this;}
}
type SceneHarness={
  add:{container(x:number,y:number):Layer};
  player(parent:Layer,x:number,y:number):{body:Layer};
  graphics(parent:Layer):unknown;
  drawCloseFielder(fielder:{body:Layer;position:FieldPosition}):void;
  createFieldGroups(far:Layer,near:Layer):void;
  setField(setting:FieldSetting):void;
};
describe('pitch fielder depth',()=>{
  it('puts far and near fielders in separate layers, preserving formations and visibility',()=>{
    const scene=new StadiumScene() as unknown as SceneHarness;
    scene.add={container:(x,y)=>new Layer(x,y)};
    scene.player=(parent,x,y)=>{const body=new Layer(x,y);parent.add(body);return {body};};
    scene.graphics=()=>({});
    scene.drawCloseFielder=vi.fn();
    const far=new Layer(),near=new Layer();
    scene.createFieldGroups(far,near);
    expect(far.list).toHaveLength(FIELD_SETTINGS.length);
    expect(near.list).toHaveLength(FIELD_SETTINGS.length);
    for(const [i,setting] of FIELD_SETTINGS.entries()){
      const coords=(layer:Layer)=>layer.list.map(({x,y})=>({x,y}));
      expect(coords(far.list[i])).toEqual(FIELD_FORMATIONS[setting].filter(p=>p.y<79).map(({x,y})=>({x,y})));
      expect(coords(near.list[i])).toEqual(FIELD_FORMATIONS[setting].filter(p=>p.y>=79).map(({x,y})=>({x,y})));
      scene.setField(setting);
      expect(far.list.map(l=>l.visible)).toEqual(FIELD_SETTINGS.map(s=>s===setting));
      expect(near.list.map(l=>l.visible)).toEqual(FIELD_SETTINGS.map(s=>s===setting));
    }
  });
});

describe('pitch running depth',()=>{
  it('draws both wickets between the far and near running layers',()=>{
    const scene=new StadiumScene() as unknown as {
      add:{container(x:number,y:number,children?:Layer[]):Layer;graphics():Layer;rectangle(x:number,y:number):Layer;text():Layer};
      create():void;
      pitch:Layer;
      bowler:{body:Layer};
      runningBehindBowler:Layer;
      runningGraphic:Layer;
    };
    scene.add={
      container:(x,y,children=[])=>new Layer(x,y).add(children),
      graphics:()=>new Layer(),
      rectangle:(x,y)=>new Layer(x,y),
      text:()=>new Layer(),
    };
    scene.create();
    const layers=scene.pitch.list;
    const far=layers.indexOf(scene.runningBehindBowler);
    const near=layers.indexOf(scene.runningGraphic);
    const bowler=layers.indexOf(scene.bowler.body);
    expect(far).toBeGreaterThanOrEqual(0);
    expect(bowler).toBeGreaterThan(far);
    expect(near).toBeGreaterThan(bowler);
    for(const x of [89,245]){
      const wicket=layers.findIndex(layer=>layer.x===x&&layer.y===87);
      expect(wicket).toBeGreaterThan(far);
      expect(wicket).toBeLessThan(near);
    }
  });
});
