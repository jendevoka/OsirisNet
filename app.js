const $ = sel => document.querySelector(sel);
const INDEX = Object.values(TYPE_KEYS).flatMap(k => DB[k].map(x=>({...x, _bucket:k})));
const byId = new Map(INDEX.map(x=>[x.id,x]));
return { INDEX, byId };
}


function getActiveTypes(){
const checked = $$('#filters input:checked').map(i=>i.dataset.type);
return checked.length ? checked : TYPES;
}


function search(INDEX, query, types){
const q = (query||'').trim().toLowerCase();
const typeSet = new Set(types.map(t=>TYPE_KEYS[t]));
return INDEX.filter(item => typeSet.has(item._bucket)).filter(item=>{
if(!q) return true;
const hay = [item.name, item.summary, item.id, (item.tags||[]).join(' '), (item.notes||''), (item.aka||[]).join(' '), (item.date||'')].join(' ').toLowerCase();
return hay.includes(q);
});
}


function renderCards(byId, items){
const box = $('#results'); box.innerHTML='';
$('#count').textContent = `${items.length} RESULTS`;
if(!items.length){ box.innerHTML = `<div class="ghost">No matches. Try fewer filters or a broader query.</div>`; return; }
items.forEach(item=>{
const el = document.createElement('article'); el.className='card';
const aka = (item.aka&&item.aka.length) ? `<span class="tiny">aka ${item.aka.join(', ')}</span>`:'';
const date = item.date ? `<span class="tiny">${item.date}</span>`: '';
el.innerHTML = `
<div class="row"><h3>${item.name}</h3><span class="pill">${item.type}</span></div>
<div class="meta">${aka} ${date}</div>
<p class="tiny" style="margin:6px 0 4px">${item.summary}</p>
<div class="tags">${(item.tags||[]).map(t=>`<span class=tag>#${t}</span>`).join('')}</div>
`;
el.addEventListener('click', ()=> openSheet(byId, item.id));
box.appendChild(el);
});
}


// Modal
const modal = document.createElement('div');
modal.className='modal';
modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"></div>`;
document.body.appendChild(modal);
function openSheet(byId, id){
const it = byId.get(id); if(!it) return;
const linkHtml = (it.links||[]).map(l=>{ const target = byId.get(l); return target ? `<span class="link" data-id="${target.id}">${target.name}</span>` : `<span class="tag">${l}</span>`; }).join(' · ');
const aka = (it.aka&&it.aka.length) ? `<div class="muted tiny">aka ${it.aka.join(', ')}</div>`:'';
const sheet = modal.querySelector('.sheet');
sheet.innerHTML = `
<div class="row"><h2>${it.name}</h2><span class="pill">${it.type}</span></div>
${aka}
${it.date?`<div class="muted tiny">${it.date}</div>`:''}
<div class="hr"></div>
<div>${it.summary}</div>
<div class="tags" style="margin-top:8px">${(it.tags||[]).map(t=>`<span class=tag>#${t}</span>`).join('')}</div>
${it.factions?`<div class="tiny" style="margin-top:6px">Factions: ${(it.factions||[]).map(fid=> byId.get(fid)?.name || fid).join(', ')}</div>`:''}
${it.notes?`<p style="margin-top:10px" class="muted tiny">${it.notes}</p>`:''}
${(it.links&&it.links.length)?`<div class="hr"></div><div class="tiny">Linked: ${linkHtml}</div>`:''}
<div class="hr"></div>
<div class="footer"><span class="tiny">ID: ${it.id}</span><button class="btn" id="close">Close</button></div>
`;
sheet.querySelector('#close').addEventListener('click', closeSheet);
sheet.querySelectorAll('.link').forEach(a=> a.addEventListener('click', (e)=>{ openSheet(byId, e.target.dataset.id) }));
modal.classList.add('open');
}
function closeSheet(){ modal.classList.remove('open'); }


// Controller
let DB, INDEX, byId;
async function boot(){
buildFilters();
DB = await loadDB();
({INDEX, byId} = indexDB(DB));
renderStats(DB);
bind();
run();
}


function bind(){
$$('#filters input').forEach(i => i.addEventListener('change', run));
$('#q').addEventListener('input', run);
$('#clear').addEventListener('click', ()=>{ $('#q').value=''; run(); });
window.addEventListener('keydown', (e)=>{ if(e.key==='/' && document.activeElement!==$('#q')){ e.preventDefault(); $('#q').focus(); } });
window.addEventListener('keydown', (e)=>{ if(e.key==='Escape') closeSheet(); });
}


function run(){
const active = getActiveTypes();
const q = $('#q').value;
const items = search(INDEX, q, active);
renderCards(byId, items);
}


boot().catch(err=>{
$('#results').innerHTML = `<div class="ghost">Failed to load database. Check <code>${err.message}</code>.</div>`;
});
