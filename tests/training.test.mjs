import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,setDayStatus,periodStats,persist,validateState,STORAGE_KEY} from '../dist/core.mjs';
import {createCellInteraction} from '../dist/interaction.mjs';
const TODAY='2026-12-10';
function fixture(value){
 let state=initialState(),time=1000,fail=false;
 if(value)state=setDayStatus(state,'water',TODAY,value,TODAY);
 const storage=new Map();
 const gestures=createCellInteraction({now:()=>time,read:(id,d)=>state.habits.find(h=>h.id===id).days[d],write:(id,d,status)=>{
  if(fail)return false;
  state=setDayStatus(state,id,d,status,TODAY);
  persist({setItem:(k,v)=>storage.set(k,v)},state);return true;
 }});
 return {gestures,value:()=>state.habits[0].days[TODAY],tick:n=>time+=n,fail:()=>fail=true,storage};
}
test('jedno klepnutí se okamžitě uloží, dvojklik vytvoří pomlčku',()=>{
 const f=fixture();f.gestures.activate('water',TODAY);assert.equal(f.value(),true);
 assert.equal(JSON.parse(f.storage.get(STORAGE_KEY)).habits[0].days[TODAY],true);
 f.tick(120);f.gestures.activate('water',TODAY,{detail:2});assert.equal(f.value(),'skip');
 assert.equal(validateState(JSON.parse(f.storage.get(STORAGE_KEY))).habits[0].days[TODAY],'skip');
});
test('dvojité mobilní klepnutí funguje i při detail=0',()=>{
 const f=fixture();f.gestures.activate('water',TODAY,{pointer:true,detail:0});f.tick(220);
 f.gestures.activate('water',TODAY,{pointer:true,detail:0});assert.equal(f.value(),'skip');
});
test('dvojklik z pomlčky ji odstraní, ze splněného vytvoří pomlčku',()=>{
 for(const [before,after] of [['skip',undefined],[true,'skip']]){
  const f=fixture(before);f.gestures.activate('water',TODAY);f.tick(100);f.gestures.activate('water',TODAY,{detail:2});assert.equal(f.value(),after);
 }
});
test('oddělené kliknutí a klávesnice nepředstavují vynechání',()=>{
 const f=fixture();f.gestures.activate('water',TODAY);f.tick(600);f.gestures.activate('water',TODAY);assert.equal(f.value(),undefined);
 const k=fixture();k.gestures.activate('water',TODAY,{pointer:false});k.tick(50);k.gestures.activate('water',TODAY,{pointer:false});assert.equal(k.value(),undefined);
});
test('rychlé kliknutí do různých buněk nenastaví pomlčku',()=>{
 const f=fixture();f.gestures.activate('water',TODAY);f.tick(80);f.gestures.activate('reading',TODAY);assert.equal(f.value(),true);
 assert.equal(JSON.parse(f.storage.get(STORAGE_KEY)).habits[1].days[TODAY],true);
});
test('neúspěšné ukládání nemění existující záznam',()=>{const f=fixture(true);f.fail();assert.equal(f.gestures.activate('water',TODAY),false);assert.equal(f.value(),true);});
test('stará data zůstávají platná a pomlčku lze odstranit nebo nahradit splněním',()=>{
 const old=validateState(initialState());const skipped=setDayStatus(old,'water',TODAY,'skip',TODAY);
 assert.deepEqual(old.habits[0].days,{});
 assert.equal(setDayStatus(skipped,'water',TODAY,true,TODAY).habits[0].days[TODAY],true);
 assert.deepEqual(setDayStatus(skipped,'water',TODAY,null,TODAY).habits[0].days,{});
 assert.throws(()=>setDayStatus(skipped,'water','2026-12-11','skip',TODAY));
});
function trainingState(){let s=initialState();for(const [d,v] of [['2026-12-07',true],['2026-12-08','skip'],['2026-12-09',true]])s=setDayStatus(s,'water',d,v,TODAY);return s;}
test('týden od pondělí: pomlčka a budoucí dny nepatří do plánu',()=>{
 const stats=periodStats(trainingState(),TODAY,TODAY,'week');assert.equal(stats.start,'2026-12-07');assert.equal(stats.end,'2026-12-13');
 assert.deepEqual(stats.habits[0],{id:'water',name:'Vypít 3 l vody',completed:2,skipped:1,planned:3});
 assert.equal(stats.habits[1].planned,4);
});
test('měsíc vynechá pomlčku, navázaná historie obsahuje celé minulé období',()=>{
 const state=trainingState();assert.equal(periodStats(state,TODAY,TODAY,'month').habits[0].planned,9);
 assert.equal(periodStats(state,'2026-11-15',TODAY,'month').habits[0].planned,30);
 assert.equal(periodStats(state,'2027-01-15',TODAY,'month').habits[0].planned,0);
 const leap=periodStats(state,'2028-02-20','2028-03-01','month');assert.equal(leap.habits[0].planned,29);
});
test('týden přes přelom roku a prázdný seznam',()=>{
 const stats=periodStats({version:1,habits:[]},'2027-01-01','2027-01-01','week');
 assert.equal(stats.start,'2026-12-28');assert.equal(stats.end,'2027-01-03');assert.deepEqual(stats.habits,[]);
});

test('barva zůstává stejná po přesunu a změně názvu, stará historie se zachová',async()=>{
 const {habitColor}=await import('../dist/core.mjs');
 const state=trainingState();
 const before=habitColor(state.habits[0]);state.habits.reverse();
 state.habits[1].name='Voda na trénink';assert.equal(habitColor(state.habits[1]),before);
 state.habits[1].color='orange';
 const storage=new Map();persist({setItem:(k,v)=>storage.set(k,v)},state);
 const restored=validateState(JSON.parse(storage.get(STORAGE_KEY)));
 assert.equal(habitColor(restored.habits[1]),'orange');
 assert.equal(restored.habits[1].days['2026-12-08'],'skip');
 assert.equal(restored.habits[1].days['2026-12-09'],true);
});

test('mřížka obsahuje 26 celých týdnů od pondělí do neděle',async()=>{
 const {historyWindow,parseDate,shiftDate}=await import('../dist/core.mjs');
 const grid=historyWindow('2026-12-11');
 assert.equal(grid.columns,26);assert.equal(grid.dates.length,182);
 assert.equal(grid.start,'2026-06-15');assert.equal(grid.end,'2026-12-13');
 assert.equal(parseDate(grid.start).getDay(),1);assert.equal(parseDate(grid.end).getDay(),0);
 assert.equal(new Set(grid.dates).size,182);
 grid.dates.forEach((date,i)=>assert.equal(date,shiftDate(grid.start,i)));
});
test('mřížka zachovává vybraný den přes rok, přestupný únor a změnu času',async()=>{
 const {historyWindow}=await import('../dist/core.mjs');
 for(const anchor of ['2027-01-01','2028-02-29','2026-03-29','2026-10-25']){
  const grid=historyWindow(anchor);assert.equal(grid.dates.includes(anchor),true);assert.equal(grid.dates.length,182);
 }
 assert.equal(historyWindow('2026-12-11',1).start,'2026-12-07');
 assert.throws(()=>historyWindow('2026-12-11',0));
});

test('začátek sledování doplní starým datům první záznam bez změny historie',async()=>{
 const {withTrackingStarts}=await import('../dist/core.mjs');
 const old=trainingState();delete old.habits[0].startedOn;
 const migrated=withTrackingStarts(old,'2026-12-11');
 assert.equal(migrated.habits[0].startedOn,'2026-12-07');
 assert.equal(migrated.habits[1].startedOn,'2026-12-11');
 assert.deepEqual(migrated.habits[0].days,old.habits[0].days);
 assert.equal(old.habits[0].startedOn,undefined);
});
test('celkový přehled začíná prvním dnem a po něm následuje další den doprava',async()=>{
 const {habitHistoryWindow}=await import('../dist/core.mjs');
 const h={id:'training',name:'Trénink',startedOn:'2026-12-11',days:{'2026-12-11':true}};
 const grid=habitHistoryWindow(h,'2026-12-11','2026-12-11');
 assert.equal(grid.dates[0],'2026-12-11');assert.equal(grid.dates[1],'2026-12-12');
 assert.equal(grid.dates[26],'2027-01-06');assert.equal(grid.columns,26);
 assert.equal(grid.dates.length,182);
});
test('celkový přehled zahrne celou starší historii a zpětné doplnění posune začátek',async()=>{
 const {habitHistoryWindow}=await import('../dist/core.mjs');
 const h={id:'training',name:'Trénink',startedOn:'2025-01-01',days:{'2026-12-11':true}};
 const grid=habitHistoryWindow(h,'2026-12-11','2026-12-11');assert.equal(grid.dates[0],'2025-01-01');assert.equal(grid.dates.includes('2026-12-11'),true);
 let s=setDayStatus(initialState(),'water','2026-12-11',true,'2026-12-11');
 s=setDayStatus(s,'water','2026-12-01',true,'2026-12-11');
 s=setDayStatus(s,'water','2026-12-01',null,'2026-12-11');
 assert.equal(s.habits[0].startedOn,'2026-12-01');
 assert.equal(s.habits[0].days['2026-12-11'],true);
});
