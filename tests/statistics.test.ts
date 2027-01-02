import {describe,it,expect} from 'vitest';
import {bowl,nextWord,nextOver,startInnings,startMatch} from '../src/game/over';
import {emptyStats,inningsSummary,loadRecords,saveRecords,updatePersonalBest,oversFaced,strikeRate,RECORDS_KEY,type InningsSummary} from '../src/game/statistics';

function memoryStorage(){
  const data=new Map<string,string>();
  return {getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);}};
}
const example=(mode:InningsSummary['mode'],runs:number):InningsSummary=>({mode,runs,balls:12,wordsSolved:1,fours:0,sixes:1,result:'out'});

describe('innings statistics',()=>{
  it('counts valid balls, solved boundaries and words, but not incremental fours or invalid guesses',()=>{
    let match=startInnings('WICKET');
    expect(match.stats).toEqual(emptyStats());
    expect(bowl(match,'ZZZZZZ').innings.stats).toBe(match.stats);
    for(const guess of ['TOWERS','BANANA','TICKET','WICKET'])match=bowl(match,guess).innings;
    expect(match.stats).toEqual({balls:4,fours:1,sixes:0,wordsSolved:1});
    expect(match.score).toBe(8);
    match=nextWord(match,'LETTER');
    match=bowl(match,'LETTER').innings;
    expect(match.stats).toEqual({balls:5,fours:1,sixes:1,wordsSolved:2});
    expect(inningsSummary(match)).toBeUndefined();
  });
  it('retains statistics on resumed words without recounting earlier balls',()=>{
    let match=startInnings('WICKET');
    match=bowl(match,'TICKET').innings;
    for(let i=0;i<5;i++)match=bowl(match,'BANANA').innings;
    expect(match.stats).toEqual({balls:6,fours:0,sixes:0,wordsSolved:0});
    match=nextOver(match,6,()=>'LETTER');
    const result=bowl(match,'WICKET');
    expect(result.innings.stats).toEqual({balls:7,fours:0,sixes:0,wordsSolved:1});
    expect(result.delivery?.runs).toBe(1);
  });
  it('summarises a completed sixty-ball innings, including its final ball',()=>{
    let match=startMatch('BOWL','ten',()=>0);
    for(let over=0;over<10;over++){
      for(let ball=0;ball<6;ball++){
        match=bowl(match,match.over.answer).innings;
        if(match.status==='between-words')match=nextWord(match,match.over.answer==='BOWL'?'CATS':'BOWL');
      }
      if(match.status==='between-overs')match=nextOver(match,4,()=>'BOWL');
    }
    expect(inningsSummary(match)).toEqual({mode:'ten',runs:360,balls:60,fours:0,sixes:60,wordsSolved:60,result:'not-out'});
    expect(oversFaced(60)).toBe('10.0');
    expect(strikeRate(360,60)).toBe(600);
  });
  it('includes a dismissal ball and never includes the hidden answer in the summary',()=>{
    const initial={...startInnings('WICKET'),appeals:5};
    const match=bowl(bowl(initial,'BANANA').innings,'BANANA').innings;
    expect(inningsSummary(match)).toEqual({mode:'test',runs:0,balls:2,fours:0,sixes:0,wordsSolved:0,result:'out'});
    expect(oversFaced(1)).toBe('0.1');
    expect(oversFaced(17)).toBe('2.5');
    expect(strikeRate(6,0)).toBe(0);
  });
});
describe('personal bests',()=>{
  it('keeps independent high scores for each format and leaves ties unchanged',()=>{
    const head=updatePersonalBest({},example('ten',20));
    expect(head.newBest).toBe(true);
    const tie=updatePersonalBest(head.book,example('ten',20));
    expect(tie).toEqual({book:head.book,newBest:false});
    expect(updatePersonalBest(head.book,example('ten',12)).book).toBe(head.book);
    const second=updatePersonalBest(head.book,example('twenty',30));
    const raised=updatePersonalBest(second.book,example('ten',25));
    expect(raised.book.ten?.runs).toBe(25);
    expect(raised.book.twenty?.runs).toBe(30);
    expect(raised.book.test).toBeUndefined();
    expect(head.book.ten?.runs).toBe(20);
  });
  it('round-trips records and ignores invalid or unexpected data',()=>{
    const store=memoryStorage();
    const book={ten:example('ten',20),test:example('test',30)};
    expect(saveRecords(book,store)).toBe(true);
    expect(loadRecords(store)).toEqual(book);
    store.setItem(RECORDS_KEY,JSON.stringify({ten:book.ten,twenty:{...book.ten,mode:'twenty',balls:-2},test:{...book.test,answer:'LETTER'}}));
    expect(loadRecords(store)).toEqual(book);
    store.setItem(RECORDS_KEY,'{broken');
    expect(loadRecords(store)).toEqual({});
  });
  it('does not throw when local storage is disabled or full',()=>{
    const blocked={getItem(){throw new Error('blocked');},setItem(){throw new Error('full');}};
    expect(loadRecords(blocked)).toEqual({});
    expect(saveRecords({},blocked)).toBe(false);
    expect(saveRecords({})).toBe(false);
  });
});
