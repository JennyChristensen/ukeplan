const KEY = "ukeplan_notes";

const form = document.querySelector("#form");
const list = document.querySelector("#list");
const stats = document.querySelector("#stats");

const titleInput = document.querySelector("#title");
const dayInput = document.querySelector("#day");
const startInput = document.querySelector("#start");
const endInput = document.querySelector("#end");
const importantInput = document.querySelector("#important");
const noteInput = document.querySelector("#note");

const filterDay = document.querySelector("#filterDay");
const filterImportant = document.querySelector("#filterImportant");
const filterDone = document.querySelector("#filterDone");
const sortSelect = document.querySelector("#sort");
const clearBtn = document.querySelector("#clear");

const formTitle = document.querySelector("#formTitle");
const editHint = document.querySelector("#editHint");
const submitBtn = document.querySelector("#submitBtn");
const cancelBtn = document.querySelector("#cancelBtn");

let editingId = null;

function load() { return JSON.parse(localStorage.getItem(KEY)) || []; }
function save(data) { localStorage.setItem(KEY, JSON.stringify(data)); }

function makeId() { return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(16).slice(2); }
function toMin(t) { const [h,m]=t.split(":").map(Number); return h*60+m; }
function formatMin(min){ const h=Math.floor(min/60); const m=min%60; if(h===0) return `${m} min`; if(m===0) return `${h} t`; return `${h} t ${m} min`; }

function resetFormUI(){
  editingId=null;
  formTitle.textContent="Legg til aktivitet";
  submitBtn.textContent="Legg til";
  cancelBtn.classList.add("hidden");
  editHint.classList.add("hidden");
  form.reset();
}

function add(item){ const data=load(); data.push(item); save(data); }
function remove(id){ save(load().filter(x=>x.id!==id)); }
function toggleImportant(id){ save(load().map(x=>x.id===id?{...x,important:!x.important}:x)); }
function toggleDone(id){ save(load().map(x=>x.id===id?{...x,done:!x.done}:x)); }
function update(id,updated){ save(load().map(x=>x.id===id?{...x,...updated}:x)); }
function clearAll(){ save([]); }

function visibleItems(){
  let data=load();
  const day=filterDay.value;
  const onlyImportant=filterImportant.checked;
  const status=filterDone.value;

  data=data.filter(x=>{
    const okDay=day==="Alle"||x.day===day;
    const okImportant=!onlyImportant||x.important;
    const okStatus=status==="all"||(status==="done"&&x.done)||(status==="notDone"&&!x.done);
    return okDay&&okImportant&&okStatus;
  });

  data.sort((a,b)=>{
    if(a.done!==b.done) return a.done?1:-1;
    const aStart=toMin(a.start);
    const bStart=toMin(b.start);
    return sortSelect.value==="timeAsc"?aStart-bStart:bStart-aStart;
  });

  return data;
}

function renderStats(items){
  const totalMinutes=items.reduce((sum,x)=>sum+Math.max(0,toMin(x.end)-toMin(x.start)),0);
  const totalDone=items.filter(x=>x.done).reduce((sum,x)=>sum+Math.max(0,toMin(x.end)-toMin(x.start)),0);
  stats.innerHTML=`Viser <b>${items.length}</b> aktiviteter. Total tid: <b>${formatMin(totalMinutes)}</b>. Fullført: <b>${formatMin(totalDone)}</b>.`;
}

function render(){
  const items=visibleItems();
  if(items.length===0){ list.innerHTML=`<li class="muted">Ingen aktiviteter.</li>`; renderStats(items); return; }

  list.innerHTML=items.map(x=>{
    const {id,title,day,start,end,important,done,note}=x;
    const duration=Math.max(0,toMin(end)-toMin(start));
    return `
      <li class="item ${done?"done":""}">
        <div>
          <div><b>${title}</b> ${important?"(Viktig)":""}</div>
          <div class="meta">${day} • ${start}–${end} • ${formatMin(duration)}</div>
          ${note?`<div class="note">- ${note}</div>`:""}
        </div>
        <div class="actions">
          <button class="small" data-action="done" data-id="${id}">${done?"Angre gjort":"Gjort"}</button>
          <button class="small" data-action="edit" data-id="${id}">Rediger</button>
          <button class="small" data-action="important" data-id="${id}">Viktig</button>
          <button class="small danger" data-action="delete" data-id="${id}">Slett</button>
        </div>
      </li>`;
  }).join("");

  renderStats(items);
}

function startEdit(id){
  const item=load().find(x=>x.id===id);
  if(!item) return;
  const {title,day,start,end,important,note}=item;
  editingId=id;
  titleInput.value=title;
  dayInput.value=day;
  startInput.value=start;
  endInput.value=end;
  importantInput.checked=important;
  noteInput.value=note||"";
  formTitle.textContent="Rediger aktivitet";
  submitBtn.textContent="Lagre endring";
  cancelBtn.classList.remove("hidden");
  editHint.classList.remove("hidden");
  titleInput.focus();
}

form.addEventListener("submit",e=>{
  e.preventDefault();
  const start=startInput.value, end=endInput.value;
  if(toMin(end)<=toMin(start)){ alert("Slutt-tid må være etter start-tid."); return; }
  const payload={
    title:titleInput.value.trim(),
    day:dayInput.value,
    start,
    end,
    important:importantInput.checked,
    note:noteInput.value.trim()
  };
  if(!payload.title) return;
  if(editingId){ update(editingId,payload); resetFormUI(); }
  else{ add({id:makeId(),done:false,...payload}); form.reset(); }
  render();
});

cancelBtn.addEventListener("click",()=>{ resetFormUI(); render(); });

list.addEventListener("click",e=>{
  const btn=e.target.closest("button");
  if(!btn) return;
  const action=btn.dataset.action;
  const itemId=btn.dataset.id;
  if(action==="delete") remove(itemId);
  if(action==="important") toggleImportant(itemId);
  if(action==="edit") startEdit(itemId);
  if(action==="done") toggleDone(itemId);
  render();
});

[filterDay,filterImportant,filterDone,sortSelect].forEach(el=>el.addEventListener("change",render));

clearBtn.addEventListener("click",()=>{
  if(!confirm("Slette alle aktiviteter?")) return;
  clearAll(); resetFormUI(); render();
});

resetFormUI(); render();
