import {STORAGE_KEY,HABIT_COLORS,habitColor,dateKey,parseDate,shiftDate,initialState,validateState,persist,setDayStatus,periodStats,historyWindow,withTrackingStarts,habitHistoryWindow} from './core.mjs?v=11';
import {createCellInteraction} from './interaction.mjs?v=11';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>dateKey(new Date());
let state=initialState(), writable=true, selectedDate=today(), editing=null, deleting=null, offlineReady=false, statsMode='week', viewMode='week';
try{const savedView=localStorage.getItem('navyky-view');if(savedView==='week'||savedView==='overview')viewMode=savedView;}catch{}
try{const saved=localStorage.getItem(STORAGE_KEY);state=saved?validateState(JSON.parse(saved)):state;const tracked=withTrackingStarts(state,today());if(!saved||tracked.habits.some((h,i)=>h.startedOn!==state.habits[i].startedOn))persist(localStorage,tracked);state=tracked;}catch(error){writable=false;showNotice('Uložená data nelze načíst. Povolte úložiště prohlížeče a stránku znovu otevřete. Data nebyla přepsána.',true);}
function showNotice(message,error=false){$('#notice').textContent=message;$('#notice').classList.toggle('error',error);}
function commit(next){
  if(!writable){showNotice('Změnu nelze uložit. Úložiště není dostupné.',true);return false;}
  try{persist(localStorage,next);state=next;showNotice('');return true;}catch{showNotice('Změnu se nepodařilo uložit. Zkontrolujte volné místo a oprávnění úložiště.',true);return false;}
}
function habitIcon(h){
 const name=h.name.toLocaleLowerCase('cs-CZ');
 const path=/vod|pit|pít/.test(name)?'<path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11Z"/>':/číst|čten|strán|knih/.test(name)?'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>':/trén|cvi|běh|posil/.test(name)?'<path d="M8 12h8M5 8v8m3-10v12m8-12v12m3-10v8M3 10v4m18-4v4"/>':'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>';
 return `<span class="habit-glyph" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path}</svg></span>`;
}
const longDate=key=>parseDate(key).toLocaleDateString('cs-CZ',{day:'numeric',month:'long',year:'numeric'});
function renderWeekTable(grid,current){
 if(!state.habits.length)return '<p class="empty">Zatím tu nejsou žádné návyky. Přidejte první.</p>';
 return `<table class="week-table habit-grid week-grid" data-columns="7" aria-label="Týdenní značení návyků"><colgroup><col class="week-name-col">${grid.dates.map(()=>'<col>').join('')}</colgroup><thead><tr><th scope="col">Návyk</th>${grid.dates.map(d=>`<th scope="col" class="${d===selectedDate?'is-selected':''}" ${d===current?'aria-current="date"':''}><span>${parseDate(d).toLocaleDateString('cs-CZ',{weekday:'short'})}</span><span class="table-date">${parseDate(d).getDate()}.</span></th>`).join('')}</tr></thead><tbody>${state.habits.map(h=>`<tr data-color="${habitColor(h)}"><th scope="row"><span class="stat-habit"><span class="color-dot" aria-hidden="true"></span><span>${esc(h.name)}</span></span></th>${grid.dates.map(d=>`<td class="${d===selectedDate?'is-selected':''}"><button type="button" class="day-control day-square week-table-control" role="checkbox" aria-checked="false" data-id="${esc(h.id)}" data-date="${d}" tabindex="${d===(selectedDate<=current?selectedDate:current)?'0':'-1'}" ${d>current||!writable?'disabled':''}></button></td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function render(){
 const current=today(),weekly=viewMode==='week',grid=historyWindow(selectedDate,weekly?1:26),step=weekly?7:1;
 $('#month').textContent=parseDate(selectedDate).toLocaleDateString('cs-CZ',{month:'long',year:'numeric'});
 const first=parseDate(grid.start),last=parseDate(grid.end);
 $('#range').textContent=weekly?(first.getMonth()===last.getMonth()?`${first.getDate()}.–${last.getDate()}. ${last.getMonth()+1}. ${last.getFullYear()}`:`${first.toLocaleDateString('cs-CZ')} – ${last.toLocaleDateString('cs-CZ')}`):`${selectedDate===current?'Dnes · ':''}${parseDate(selectedDate).toLocaleDateString('cs-CZ')}`;
 document.querySelectorAll('[data-view-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.viewMode===viewMode)));
 $('#grid-range').hidden=weekly;
 $('#overview-help').textContent=weekly?'Klepnutí na políčko = splněno. Dvojité klepnutí = volný den (pomlčka).':'Kroužek označí vybraný den, čtverečky jdou od začátku sledování zleva doprava. Klepnutí = splněno, dvojité klepnutí = volný den (pomlčka).';
 $('#grid-range').textContent='Historie od prvního dne sledování · zleva doprava';
 $('#habit-overview').innerHTML=weekly?renderWeekTable(grid,current):state.habits.map((h,index)=>{const habitGrid=weekly?grid:habitHistoryWindow(h,selectedDate,current);const focusDate=selectedDate<=current?selectedDate:(current>=habitGrid.start?current:null);return `
  <article class="habit-card" data-color="${habitColor(h)}" aria-labelledby="habit-title-${index}">
   <div class="habit-card-header"><div class="habit-card-name">${habitIcon(h)}<h2 id="habit-title-${index}">${esc(h.name)}</h2></div>
    <button type="button" class="day-control card-toggle" role="checkbox" aria-checked="false" data-id="${esc(h.id)}" data-date="${selectedDate}" ${selectedDate>current||!writable?'disabled':''}></button>
   </div>
   <div class="habit-grid ${weekly?'week-grid':''}" role="group" aria-label="${weekly?'Týdenní značení':'Historie'} návyku ${esc(h.name)}" data-columns="${habitGrid.columns}" style="--grid-columns:${habitGrid.columns}">${habitGrid.dates.map(d=>`${weekly?`<div class="week-day"><div class="week-day-label"><span>${parseDate(d).toLocaleDateString('cs-CZ',{weekday:'short'})}</span><span class="week-date">${parseDate(d).getDate()}.</span></div>`:''}<button type="button" class="day-control day-square ${weekly?'week-square':''}" role="checkbox" aria-checked="false" data-id="${esc(h.id)}" data-date="${d}" tabindex="${d===focusDate?'0':'-1'}" ${d>current||!writable?'disabled':''}></button>${weekly?'</div>':''}`).join('')}</div>
  </article>`;}).join('')||'<p class="empty">Zatím tu nejsou žádné návyky. Přidejte první.</p>';
 syncDayControls();renderStats();
 $('#today').disabled=selectedDate===current;
 const previousKey=shiftDate(selectedDate,-step),nextKey=shiftDate(selectedDate,step);
 $('#previous').disabled=previousKey.length!==10||previousKey<'1900-01-01';$('#next').disabled=nextKey.length!==10||nextKey>'9999-12-25';
 $('#previous').setAttribute('aria-label',weekly?'Předchozí týden':'Předchozí den');$('#next').setAttribute('aria-label',weekly?'Další týden':'Další den');
 $('#jump').value=selectedDate;
 $('#storage-status').textContent=writable?'Ukládá se v tomto zařízení':'Úložiště není dostupné';
}
function syncDayControls(){
 const habits=new Map(state.habits.map(h=>[h.id,h]));
 $('#habit-overview').querySelectorAll('.day-control').forEach(button=>{
  const h=habits.get(button.dataset.id),date=button.dataset.date,value=h.days[date];
  button.setAttribute('aria-checked',value==='skip'?'mixed':String(value===true));
  const status=value==='skip'?'nemám dělat':value===true?'splněno':'nesplněno';
  const quick=button.classList.contains('card-toggle');
  button.setAttribute('aria-label',`${h.name}, ${longDate(date)}, ${quick?'vybraný den, ':''}${status}${date>today()?', budoucí den':''}`);
  button.title=`${longDate(date)} · ${status}`;
  button.classList.toggle('is-complete',value===true);
  button.classList.toggle('is-skipped',value==='skip');
  button.classList.toggle('is-today',date===today());
  button.classList.toggle('is-selected',date===selectedDate);
  if(date===today())button.setAttribute('aria-current','date');else button.removeAttribute('aria-current');
 });
}
function writeDay(id,date,status){
 try{
  const saved=commit(setDayStatus(state,id,date,status,today()));
  syncDayControls();renderStats();return saved;
 }catch(error){showNotice(error.message,true);syncDayControls();return false;}
}
const interaction=createCellInteraction({
 read:(id,date)=>state.habits.find(h=>h.id===id)?.days[date],write:writeDay
});
let pointerCell=null;
$('#habit-overview').addEventListener('pointerdown',e=>{
 const button=e.target.closest('.day-control');
 pointerCell=button?`${button.dataset.id}/${button.dataset.date}`:null;
});
$('#habit-overview').addEventListener('click',e=>{
 const button=e.target.closest('.day-control');if(!button||button.disabled)return;
 const key=`${button.dataset.id}/${button.dataset.date}`;
 interaction.activate(button.dataset.id,button.dataset.date,{pointer:pointerCell===key||e.detail>0,detail:e.detail});pointerCell=null;
});
$('#habit-overview').addEventListener('dblclick',e=>e.preventDefault());
$('#habit-overview').addEventListener('keydown',e=>{
 pointerCell=null;
 const button=e.target.closest('.day-control');if(!button||button.disabled)return;
 if(e.key===' '&&e.shiftKey){
  e.preventDefault();interaction.reset();
  const value=state.habits.find(h=>h.id===button.dataset.id)?.days[button.dataset.date];
  writeDay(button.dataset.id,button.dataset.date,value==='skip'?null:'skip');return;
 }
 const weekly=!!button.closest('.week-grid');
 const columns=Number(button.closest('.habit-grid')?.dataset.columns)||26;
 const delta=(weekly?{ArrowLeft:-1,ArrowRight:1}:{ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns})[e.key];
 if(delta&&button.classList.contains('day-square')){
  e.preventDefault();
  const date=shiftDate(button.dataset.date,delta),grid=button.closest('.week-table')?button.closest('tr'):button.closest('.habit-grid');
  const next=[...grid.querySelectorAll('.day-square')].find(cell=>cell.dataset.date===date&&!cell.disabled);
  if(next){grid.querySelectorAll('.day-square').forEach(cell=>cell.tabIndex=-1);next.tabIndex=0;next.focus();}
 }
});
function renderStats(){
 const stats=periodStats(state,selectedDate,today(),statsMode);
 $('#stats-range').textContent=`${longDate(stats.start)} – ${longDate(stats.end)}`;
 document.querySelectorAll('[data-stats-period]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.statsPeriod===statsMode)));
 $('#stats-table').innerHTML=stats.habits.length?`<table aria-label="Statistika návyků"><colgroup><col class="stats-name-col"><col><col></colgroup><thead><tr><th scope="col">Návyk</th><th scope="col">Splněno / plán</th><th scope="col">Neplánováno</th></tr></thead><tbody>${stats.habits.map(h=>`<tr><th scope="row"><span class="stat-habit"><span class="color-dot" data-color="${habitColor(state.habits.find(item=>item.id===h.id))}" aria-hidden="true"></span><span>${esc(h.name)}</span></span></th><td>${h.completed} / ${h.planned}</td><td>${h.skipped}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">Statistika se zobrazí po přidání návyku.</p>';
}
document.querySelectorAll('[data-stats-period]').forEach(button=>button.onclick=()=>{statsMode=button.dataset.statsPeriod;renderStats();});
 document.querySelectorAll('[data-view-mode]').forEach(button=>button.onclick=()=>{
  viewMode=button.dataset.viewMode;interaction.reset();
  try{localStorage.setItem('navyky-view',viewMode);}catch{}
  render();
 });
function navigate(key){interaction.reset();selectedDate=key;render();}
$('#previous').onclick=()=>navigate(shiftDate(selectedDate,viewMode==='week'?-7:-1));$('#next').onclick=()=>navigate(shiftDate(selectedDate,viewMode==='week'?7:1));$('#today').onclick=()=>navigate(today());
$('#jump').onchange=e=>{if(e.target.value&&e.target.checkValidity()){try{parseDate(e.target.value);navigate(e.target.value);}catch{showNotice('Vyberte platné datum.',true);}}};
function openEditor(id=null){editing=id;const h=state.habits.find(h=>h.id===id);$('#editor-title').textContent=h?'Upravit návyk':'Přidat návyk';$('#habit-color').value=h?habitColor(h):HABIT_COLORS[state.habits.length%HABIT_COLORS.length];updateColorPreview();$('#habit-name').value=h?.name||'';$('#habit-name').setCustomValidity('');$('#editor').showModal();$('#habit-name').focus();}
function updateColorPreview(){$('#color-preview').dataset.color=$('#habit-color').value;}
$('#habit-color').onchange=updateColorPreview;
$('#add').onclick=()=>openEditor();$('#habit-name').oninput=e=>e.target.setCustomValidity('');
$('#habit-form').onsubmit=e=>{e.preventDefault();const name=$('#habit-name').value.trim();if(!name){$('#habit-name').setCustomValidity('Vyplňte název návyku.');$('#habit-name').reportValidity();return;}const next=structuredClone(state);if(editing){const h=next.habits.find(h=>h.id===editing);if(!h){$('#editor').close();return;}h.name=name;h.color=$('#habit-color').value;}else next.habits.push({id:crypto.randomUUID(),name,color:$('#habit-color').value,startedOn:today(),days:{}});if(commit(next)){$('#editor').close();render();if($('#manager').open)renderManager();}};
function renderManager(){
 $('#manage-list').innerHTML=state.habits.length?state.habits.map((h,i)=>`<div class="manage-item"><p class="manage-name stat-habit"><span class="color-dot" data-color="${habitColor(h)}" aria-hidden="true"></span>${esc(h.name)}</p><div class="manage-actions"><button data-edit="${esc(h.id)}" aria-label="Upravit ${esc(h.name)}">Upravit</button><button data-move="-1" data-id="${esc(h.id)}" aria-label="Posunout ${esc(h.name)} nahoru" ${i===0?'disabled':''}>Nahoru</button><button data-move="1" data-id="${esc(h.id)}" aria-label="Posunout ${esc(h.name)} dolů" ${i===state.habits.length-1?'disabled':''}>Dolů</button><button class="delete" data-delete="${esc(h.id)}" aria-label="Smazat ${esc(h.name)}">Smazat</button></div></div>`).join(''):'<p class="dialog-description">Žádné návyky k úpravě.</p>';
}
$('#manage').onclick=()=>{renderManager();$('#manager').showModal();};$('#manager-done').onclick=()=>$('#manager').close();
$('#manage-list').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.edit)openEditor(b.dataset.edit);if(b.dataset.move){const next=structuredClone(state),i=next.habits.findIndex(h=>h.id===b.dataset.id),j=i+Number(b.dataset.move);if(i>=0&&j>=0&&j<next.habits.length){[next.habits[i],next.habits[j]]=[next.habits[j],next.habits[i]];if(commit(next)){render();renderManager();const moved=[...$('#manage-list').querySelectorAll('[data-move]')].find(x=>x.dataset.id===b.dataset.id&&x.dataset.move===b.dataset.move);if(moved&&!moved.disabled)moved.focus();}}}if(b.dataset.delete){deleting=b.dataset.delete;const h=state.habits.find(h=>h.id===deleting);$('#delete-description').textContent=h.name;$('#delete-dialog').showModal();$('#delete-dialog [data-close]').focus();}};
$('#confirm-delete').onclick=()=>{const next=structuredClone(state);next.habits=next.habits.filter(h=>h.id!==deleting);if(commit(next)){$('#delete-dialog').close();render();renderManager();}};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('#theme').value=document.documentElement.dataset.theme||'dark';$('#theme').onchange=e=>{try{localStorage.setItem('navyky-theme',e.target.value);}catch{showNotice('Vzhled se nepodařilo uložit.',true);}document.documentElement.dataset.theme=e.target.value;updateThemeColor();};
function updateThemeColor(){const dark=document.documentElement.dataset.theme==='dark'||(document.documentElement.dataset.theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);$('meta[name=theme-color]').content=dark?'#15151c':'#f6f5f8';}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',updateThemeColor);updateThemeColor();
$('#offline-info').onclick=()=>{$('#offline-state').textContent=offlineReady?'Aplikace je připravena fungovat i bez připojení. Po zavření ji můžete znovu otevřít.':'Pro offline používání je potřeba dokončit první načtení přes zabezpečenou adresu. Nechte aplikaci chvíli otevřenou s připojením.';$('#offline-dialog').showModal();};
if('serviceWorker' in navigator){
 const hadController=!!navigator.serviceWorker.controller;let reloading=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&!reloading){reloading=true;location.reload();}});
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{offlineReady=true;}).catch(()=>{offlineReady=false;});
}
window.addEventListener('storage',e=>{if(e.key==='navyky-view'){viewMode=e.newValue==='overview'?'overview':'week';interaction.reset();render();}if(e.key===STORAGE_KEY&&e.newValue){try{state=validateState(JSON.parse(e.newValue));render();if($('#manager').open)renderManager();}catch{showNotice('Data v jiném okně nelze načíst.',true);}}if(e.key==='navyky-theme'){document.documentElement.dataset.theme=e.newValue||'dark';$('#theme').value=e.newValue||'dark';updateThemeColor();}});
let lastDay=today();function refreshDay(){if(today()!==lastDay){const followed=selectedDate===lastDay;lastDay=today();if(followed)selectedDate=lastDay;render();}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay();});window.addEventListener('focus',refreshDay);setInterval(refreshDay,30000);
render();
