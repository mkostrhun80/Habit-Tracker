export const STORAGE_KEY = 'navyky-data-v1';
export const HABIT_COLORS=['blue','purple','orange','teal','rose','amber'];
export function habitColor(habit){
  if(HABIT_COLORS.includes(habit.color))return habit.color;
  if(habit.id==='water')return 'blue';
  if(habit.id==='reading')return 'purple';
  let hash=0;for(const c of habit.id)hash=(hash*31+c.charCodeAt(0))>>>0;
  return HABIT_COLORS[hash%HABIT_COLORS.length];
}
export const dateKey = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export function parseDate(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw new Error('Neplatné datum');
  const [y,m,d] = key.split('-').map(Number);
  const date = new Date(y,m-1,d,12);
  if (dateKey(date)!==key) throw new Error('Neplatné datum');
  return date;
}
export function shiftDate(key, amount) { const date=parseDate(key); date.setDate(date.getDate()+amount); return dateKey(date); }
export function historyWindow(anchor,weeks=26){
  const date=parseDate(anchor);
  if(!Number.isInteger(weeks)||weeks<1||weeks>52)throw new Error('Neplatný počet týdnů.');
  const monday=shiftDate(anchor,-((date.getDay()+6)%7));
  const start=shiftDate(monday,-7*(weeks-1));
  const dates=Array.from({length:weeks*7},(_,i)=>shiftDate(start,i));
  return {start,end:dates.at(-1),dates,columns:weeks};
}
export function withTrackingStarts(state,current){
  parseDate(current);
  const next=structuredClone(state);
  for(const h of next.habits){
    h.startedOn=[h.startedOn||current,current,...Object.keys(h.days)].sort()[0];
  }
  return validateState(next);
}
export function habitHistoryWindow(habit,anchor,current){
  parseDate(anchor);parseDate(current);
  const records=Object.keys(habit.days);
  const first=[habit.startedOn||current,current,...records].sort()[0];
  const start=anchor<first?anchor:first;
  const last=[anchor,current,...records].sort().at(-1);
  const utc=key=>{const [y,m,d]=key.split('-').map(Number);return Date.UTC(y,m-1,d);};
  const count=Math.max(182,Math.round((utc(last)-utc(start))/86400000)+1);
  const dates=[];
  for(let i=0;i<Math.ceil(count/26)*26;i++){
    const key=shiftDate(start,i);if(key.length!==10)break;dates.push(key);
  }
  return {start,end:dates.at(-1),dates,columns:26};
}
export function initialState() {return {version:1,habits:[{id:'water',name:'Vypít 3 l vody',days:{}},{id:'reading',name:'Přečíst 5–10 stránek',days:{}}]};}
export function validateState(state) {
  if(state?.version!==1||!Array.isArray(state.habits)) throw new Error('Neplatná uložená data');
  const ids=new Set();
  for(const h of state.habits){
    if(typeof h.id!=='string'||!h.id||ids.has(h.id)||typeof h.name!=='string'||!h.name.trim()||h.name.length>120||!h.days||typeof h.days!=='object'||Array.isArray(h.days)) throw new Error('Neplatný návyk');
    ids.add(h.id);
    if(h.color!==undefined&&!HABIT_COLORS.includes(h.color))throw new Error('Neplatná barva návyku');
    if(h.startedOn!==undefined)parseDate(h.startedOn);
    for(const [date,value] of Object.entries(h.days)){parseDate(date);if(value!==true&&value!=='skip')throw new Error('Neplatný záznam');}
  }
  return state;
}
export function persist(storage,state){validateState(state);storage.setItem(STORAGE_KEY,JSON.stringify(state));return state;}
export function setCompletion(state,id,date,checked,today){
  return setDayStatus(state,id,date,checked?true:null,today);
}
export function setDayStatus(state,id,date,status,today){
  parseDate(date);parseDate(today);
  if(date>today)throw new Error('Budoucí dny nelze upravovat.');
  if(status!==true&&status!=='skip'&&status!==null)throw new Error('Neplatný stav dne.');
  const next=structuredClone(state),habit=next.habits.find(h=>h.id===id);
  if(!habit)throw new Error('Návyk neexistuje.');
  if(status!==null){habit.days[date]=status;habit.startedOn=habit.startedOn&&habit.startedOn<date?habit.startedOn:date;}else delete habit.days[date];
  return next;
}
export function periodStats(state,anchor,today,mode='week'){
  const date=parseDate(anchor);parseDate(today);
  if(mode!=='week'&&mode!=='month')throw new Error('Neplatné období.');
  let start,end;
  if(mode==='week'){
    start=shiftDate(anchor,-((date.getDay()+6)%7));end=shiftDate(start,6);
  }else{
    start=dateKey(new Date(date.getFullYear(),date.getMonth(),1,12));
    end=dateKey(new Date(date.getFullYear(),date.getMonth()+1,0,12));
  }
  const through=end<today?end:today;
  const habits=state.habits.map(h=>{
    let completed=0,skipped=0,planned=0;
    for(let d=start;d<=through;d=shiftDate(d,1)){
      if(h.days[d]==='skip'){skipped++;continue;}
      planned++;if(h.days[d]===true)completed++;
    }
    return {id:h.id,name:h.name,completed,skipped,planned};
  });
  return {start,end,through,habits};
}
