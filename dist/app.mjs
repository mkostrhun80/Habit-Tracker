import {STORAGE_KEY,HABIT_COLORS,habitColor,dateKey,parseDate,shiftDate,initialState,validateState,persist,setDayStatus,periodStats} from './core.mjs?v=7';
import {createCellInteraction} from './interaction.mjs?v=7';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>dateKey(new Date());
let state=initialState(), writable=true, start=shiftDate(today(),-1), editing=null, deleting=null, offlineReady=false, statsMode='week';
try{const saved=localStorage.getItem(STORAGE_KEY);state=saved?validateState(JSON.parse(saved)):persist(localStorage,state);}catch(error){writable=false;showNotice('Uložená data nelze načíst. Povolte úložiště prohlížeče a stránku znovu otevřete. Data nebyla přepsána.',true);}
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
function render(){
 const current=today(), dates=[start,shiftDate(start,1),shiftDate(start,2)], first=parseDate(start), last=parseDate(dates[2]);
 $('#month').textContent=first.toLocaleDateString('cs-CZ',{month:'long',year:'numeric'});
 $('#range').textContent=first.getFullYear()!==last.getFullYear()?`${first.toLocaleDateString('cs-CZ')} – ${last.toLocaleDateString('cs-CZ')}`:first.getMonth()!==last.getMonth()?`${first.getDate()}. ${first.getMonth()+1}. – ${last.getDate()}. ${last.getMonth()+1}. ${last.getFullYear()}`:`${first.getDate()}.–${last.getDate()}. ${last.getMonth()+1}. ${last.getFullYear()}`;
 $('#habit-table').innerHTML=`<table aria-label="Splnění návyků podle dnů"><colgroup><col class="name-col"><col><col><col></colgroup><thead><tr><th scope="col">Návyk</th>${dates.map(d=>`<th scope="col" class="${d===current?'today':''}" ${d===current?'aria-current="date"':''}><div class="day-label">${d===current?'Dnes':parseDate(d).toLocaleDateString('cs-CZ',{weekday:'short'})}</div><span>${parseDate(d).getDate()}. ${parseDate(d).getMonth()+1}.</span></th>`).join('')}</tr></thead><tbody>${state.habits.map(h=>`<tr class="habit-row" data-color="${habitColor(h)}"><th scope="row"><div class="habit-label">${habitIcon(h)}<span>${esc(h.name)}</span></div></th>${dates.map(d=>`<td class="${d===current?'today':''}"><label class="check-area"><input type="checkbox" data-id="${esc(h.id)}" data-date="${d}" title="Klepnutí: splněno. Dvojklik: nemám dělat. Klávesnice: Shift + mezerník." aria-label="${esc(h.name)}, ${longDate(d)}${d>current?', budoucí den':''}" ${h.days[d]===true?'checked':''} ${d>current||!writable?'disabled':''}></label></td>`).join('')}</tr>`).join('')}</tbody></table>${state.habits.length?'':'<p class="empty">Zatím tu nejsou žádné návyky. Přidejte první.</p>'}`;
 syncCheckboxes();renderStats();
 $('#today').disabled=dates.includes(current)&&start===shiftDate(current,-1);
 $('#previous').disabled=start<='1900-01-03';$('#next').disabled=start>='9999-12-27';
 $('#jump').value=start;
 $('#storage-status').textContent=writable?'Ukládá se v tomto zařízení':'Úložiště není dostupné';
}
function syncCheckboxes(){
 $('#habit-table').querySelectorAll('input[type=checkbox]').forEach(input=>{
  const value=state.habits.find(h=>h.id===input.dataset.id)?.days[input.dataset.date];
  input.checked=value===true;input.indeterminate=value==='skip';
  input.setAttribute('aria-checked',value==='skip'?'mixed':String(value===true));
  const h=state.habits.find(h=>h.id===input.dataset.id);
  input.setAttribute('aria-label',`${h.name}, ${longDate(input.dataset.date)}${value==='skip'?', nemám dělat':''}${input.dataset.date>today()?', budoucí den':''}`);
 });
}
function writeDay(id,date,status){
 try{
  const saved=commit(setDayStatus(state,id,date,status,today()));
  syncCheckboxes();renderStats();return saved;
 }catch(error){showNotice(error.message,true);syncCheckboxes();return false;}
}
const interaction=createCellInteraction({
 read:(id,date)=>state.habits.find(h=>h.id===id)?.days[date],write:writeDay
});
let pointerCell=null,activation=null;
$('#habit-table').addEventListener('pointerdown',e=>{
 const area=e.target.closest('.check-area');
 const input=area?.querySelector('input');
 pointerCell=input?`${input.dataset.id}/${input.dataset.date}`:null;
});
$('#habit-table').addEventListener('click',e=>{
 const input=e.target;if(!input.matches('input[type=checkbox]')||input.disabled)return;
 const key=`${input.dataset.id}/${input.dataset.date}`;
 activation={pointer:pointerCell===key||e.detail>0,detail:e.detail};pointerCell=null;
});
$('#habit-table').addEventListener('change',e=>{
 const input=e.target;if(!input.matches('input[type=checkbox]'))return;
 interaction.activate(input.dataset.id,input.dataset.date,activation||{pointer:false});activation=null;
});
$('#habit-table').addEventListener('dblclick',e=>e.preventDefault());
$('#habit-table').addEventListener('keydown',e=>{
 pointerCell=null;
 const input=e.target;if(!input.matches('input[type=checkbox]')||input.disabled)return;
 if(e.key===' '&&e.shiftKey){
  e.preventDefault();interaction.reset();
  const value=state.habits.find(h=>h.id===input.dataset.id)?.days[input.dataset.date];
  writeDay(input.dataset.id,input.dataset.date,value==='skip'?null:'skip');
 }
});
function renderStats(){
 const stats=periodStats(state,shiftDate(start,1),today(),statsMode);
 $('#stats-range').textContent=`${longDate(stats.start)} – ${longDate(stats.end)}`;
 document.querySelectorAll('[data-stats-period]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.statsPeriod===statsMode)));
 $('#stats-table').innerHTML=stats.habits.length?`<table aria-label="Statistika návyků"><colgroup><col class="stats-name-col"><col><col></colgroup><thead><tr><th scope="col">Návyk</th><th scope="col">Splněno / plán</th><th scope="col">Neplánováno</th></tr></thead><tbody>${stats.habits.map(h=>`<tr><th scope="row"><span class="stat-habit"><span class="color-dot" data-color="${habitColor(state.habits.find(item=>item.id===h.id))}" aria-hidden="true"></span><span>${esc(h.name)}</span></span></th><td>${h.completed} / ${h.planned}</td><td>${h.skipped}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">Statistika se zobrazí po přidání návyku.</p>';
}
document.querySelectorAll('[data-stats-period]').forEach(button=>button.onclick=()=>{statsMode=button.dataset.statsPeriod;renderStats();});
function navigate(key){interaction.reset();start=key;render();}
$('#previous').onclick=()=>navigate(shiftDate(start,-3));$('#next').onclick=()=>navigate(shiftDate(start,3));$('#today').onclick=()=>navigate(shiftDate(today(),-1));
$('#jump').onchange=e=>{if(e.target.value&&e.target.checkValidity()){try{parseDate(e.target.value);navigate(e.target.value);}catch{showNotice('Vyberte platné datum.',true);}}};
function openEditor(id=null){editing=id;const h=state.habits.find(h=>h.id===id);$('#editor-title').textContent=h?'Upravit návyk':'Přidat návyk';$('#habit-color').value=h?habitColor(h):HABIT_COLORS[state.habits.length%HABIT_COLORS.length];updateColorPreview();$('#habit-name').value=h?.name||'';$('#habit-name').setCustomValidity('');$('#editor').showModal();$('#habit-name').focus();}
function updateColorPreview(){$('#color-preview').dataset.color=$('#habit-color').value;}
$('#habit-color').onchange=updateColorPreview;
$('#add').onclick=()=>openEditor();$('#habit-name').oninput=e=>e.target.setCustomValidity('');
$('#habit-form').onsubmit=e=>{e.preventDefault();const name=$('#habit-name').value.trim();if(!name){$('#habit-name').setCustomValidity('Vyplňte název návyku.');$('#habit-name').reportValidity();return;}const next=structuredClone(state);if(editing){const h=next.habits.find(h=>h.id===editing);if(!h){$('#editor').close();return;}h.name=name;h.color=$('#habit-color').value;}else next.habits.push({id:crypto.randomUUID(),name,color:$('#habit-color').value,days:{}});if(commit(next)){$('#editor').close();render();if($('#manager').open)renderManager();}};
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
window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY&&e.newValue){try{state=validateState(JSON.parse(e.newValue));render();if($('#manager').open)renderManager();}catch{showNotice('Data v jiném okně nelze načíst.',true);}}if(e.key==='navyky-theme'){document.documentElement.dataset.theme=e.newValue||'dark';$('#theme').value=e.newValue||'dark';updateThemeColor();}});
let lastDay=today();function refreshDay(){if(today()!==lastDay){const followed=start===shiftDate(lastDay,-1);lastDay=today();if(followed)start=shiftDate(lastDay,-1);render();}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay();});window.addEventListener('focus',refreshDay);setInterval(refreshDay,30000);
render();
