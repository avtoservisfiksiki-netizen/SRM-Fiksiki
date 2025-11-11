
// Core script for CRM v3.1 - buttons fixed, menu toggling, greeting shown on load (no login)
const LS_KEY = 'fixiki_crm_v3_1';
let state = { users: [], clients: [], stock: [], services: [], orders: [], logs: [] };

function uid(pref='id'){ return pref+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function save(){ localStorage.setItem(LS_KEY, JSON.stringify(state)); renderAll(); }
function load(){ const s = localStorage.getItem(LS_KEY); if(s){ try{ state = JSON.parse(s); }catch(e){ console.error('parse err',e); } } if(!state.users || state.users.length===0) seedDemo(); }

function seedDemo(){
  state = {
    users: [{id:uid('u'), login:'admin', role:'admin', pin:'1234'}],
    clients: [
      {id:uid('c'), name:'Іван Петров', phone:'+380971234567', cars:[{plate:'AA1234BB', make:'VW Passat'}], history:[], photo:null},
      {id:uid('c'), name:'Олена Іванова', phone:'+380501112233', cars:[{plate:'BC4321CC', make:'Toyota Corolla'}], history:[], photo:null}
    ],
    stock: [
      {id:uid('p'), name:'Масло 5W-40 (1л)', qty:25, min:5, price:350},
      {id:uid('p'), name:'Фільтр масляний', qty:10, min:2, price:120}
    ],
    services: [{id:uid('s'), name:'Заміна масла', price:800},{id:uid('s'), name:'Діагностика', price:600}],
    orders: [],
    logs: []
  };
  save();
}

// UI Helpers
function showToast(txt){ const el = document.createElement('div'); el.textContent = txt; el.style.position='fixed'; el.style.right='18px'; el.style.bottom='18px'; el.style.padding='8px 12px'; el.style.background='#2ecc71'; el.style.color='#042'; el.style.borderRadius='8px'; document.body.appendChild(el); setTimeout(()=>el.remove(),2200); }

// Rendering
function renderAll(){
  renderDashboard(); renderClients(); renderOrders(); renderStock(); renderAnalytics();
}
function renderDashboard(){
  document.getElementById('k-clients').textContent = state.clients.length;
  const open = state.orders.filter(o=> o.status!=='виконано' && o.status!=='скасовано').length;
  document.getElementById('k-open').textContent = open;
  document.getElementById('k-stock').textContent = state.stock.length;
  const tbody = document.querySelector('#recent-table tbody'); tbody.innerHTML='';
  state.orders.slice().reverse().slice(0,6).forEach(o=>{ const tr=document.createElement('tr'); tr.innerHTML=`<td>${o.id.substring(0,6)}</td><td>${o.clientName}</td><td>${(o.total||0).toFixed(2)} ₴</td><td>${o.status}</td>`; tbody.appendChild(tr); });
}
function renderClients(){
  const tbody = document.querySelector('#clients-table tbody'); tbody.innerHTML='';
  state.clients.forEach(c=>{ const cars = (c.cars||[]).map(x=>x.plate+' ('+x.make+')').join('; '); const tr=document.createElement('tr'); tr.innerHTML=`<td>${c.name}</td><td>${c.phone}</td><td>${cars}</td><td>${(c.history||[]).length}</td><td><button class="btn" data-action="view-client" data-id="${c.id}">Відкрити</button> <button class="btn ghost" data-action="edit-client" data-id="${c.id}">Ред.</button></td>`; tbody.appendChild(tr); });
}
function renderOrders(){
  const tbody = document.querySelector('#orders-table tbody'); tbody.innerHTML='';
  state.orders.slice().reverse().forEach(o=>{ const tr=document.createElement('tr'); tr.innerHTML=`<td>${o.id.substring(0,6)}</td><td>${o.clientName}</td><td>${o.type}</td><td>${(o.total||0).toFixed(2)} ₴</td><td>${o.status}</td><td><button class="btn" data-action="view-order" data-id="${o.id}">Відкрити</button></td>`; tbody.appendChild(tr); });
}
function renderStock(){
  const tbody = document.querySelector('#stock-table tbody'); tbody.innerHTML='';
  state.stock.forEach(p=>{ const low = p.qty < p.min ? ' <span style="color:#ff6b6b">(низький)</span>' : ''; const tr=document.createElement('tr'); tr.innerHTML=`<td>${p.name}</td><td>${p.qty}${low}</td><td>${p.min}</td><td>${p.price.toFixed(2)} ₴</td><td><button class="btn ghost" data-action="edit-stock" data-id="${p.id}">Ред.</button> <button class="btn" data-action="take-stock" data-id="${p.id}">Списати</button></td>`; tbody.appendChild(tr); });
}
function renderAnalytics(){
  const ctx = document.getElementById('chart-services'); if(!ctx) return;
  const labels = state.services.map(s=>s.name);
  const data = state.services.map(s=> state.orders.reduce((acc,o)=> acc + (o.items? o.items.filter(it=>it.serviceId===s.id).reduce((ss,i)=>ss+i.qty,0):0),0));
  try{ new Chart(ctx, {type:'bar', data:{labels, datasets:[{label:'Послуги', data, backgroundColor:'rgba(0,188,212,0.6)'}]}}); }catch(e){ console.warn(e); }
}

// Modal helpers
const modal = document.getElementById('modal'); function openModal(html){ modal.classList.add('active'); document.getElementById('modal-inner').innerHTML = html; modal.setAttribute('aria-hidden','false'); document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click', closeModal)); } function closeModal(){ modal.classList.remove('active'); document.getElementById('modal-inner').innerHTML=''; modal.setAttribute('aria-hidden','true'); }

// Event wiring - menu
document.querySelectorAll('.mv').forEach(b=> b.addEventListener('click', ()=>{ document.querySelectorAll('.mv').forEach(x=>x.classList.remove('active')); b.classList.add('active'); document.querySelectorAll('.view').forEach(v=>v.style.display='none'); document.getElementById('view-'+b.dataset.view).style.display='block'; if(b.dataset.view==='analytics') renderAnalytics(); }));
// menu toggle for mobile
document.getElementById('menu-toggle').addEventListener('click', ()=>{ const sb = document.getElementById('sidebar'); sb.style.display = sb.style.display === 'none' ? 'flex' : 'none'; });

// Delegated body clicks
document.body.addEventListener('click', (e)=>{ const t = e.target.closest('[data-action]'); if(!t) return; const act = t.dataset.action, id = t.dataset.id; if(act==='view-client') viewClient(id); if(act==='edit-client') openClientEditor(id); if(act==='view-order') viewOrder(id); if(act==='edit-stock') openStockEditor(id); if(act==='take-stock') openStockTake(id); });

// Add client
document.getElementById('btn-add-client').addEventListener('click', ()=> openClientEditor());
function openClientEditor(id=null){
  const c = id ? state.clients.find(x=>x.id===id) : null;
  const html = `<h3>${c?'Редагувати клієнта':'Додати клієнта'}</h3><div style="display:flex;flex-direction:column;gap:8px"><input id="c-name" class="input" placeholder="Ім'я" value="${c?c.name:''}"><input id="c-phone" class="input" placeholder="Телефон" value="${c?c.phone:''}"><input id="c-car" class="input" placeholder="Авто (марка|номер; ...)" value="${c? (c.cars||[]).map(x=>x.plate+'|'+x.make).join(';'):''}"><div style="display:flex;justify-content:flex-end;gap:8px"><button id="save-client" class="btn">Зберегти</button><button data-close class="btn ghost">Відмінити</button></div></div>`;
  openModal(html);
  document.getElementById('save-client').addEventListener('click', ()=>{
    const name = document.getElementById('c-name').value.trim(); const phone = document.getElementById('c-phone').value.trim(); const carsRaw = document.getElementById('c-car').value.trim();
    if(!name||!phone){ alert('Імя та телефон потрібні'); return; }
    const cars = carsRaw ? carsRaw.split(';').map(s=>{ const parts = s.split('|'); return {plate:parts[0].trim(), make:parts[1]?parts[1].trim():''}; }) : [];
    if(c){ Object.assign(c,{name,phone,cars}); showToast('Клієнт оновлений'); } else { state.clients.push({id:uid('c'), name, phone, cars, history:[]}); showToast('Клієнта додано'); }
    save(); closeModal();
  });
}

// Orders
document.getElementById('btn-new-order').addEventListener('click', ()=> openOrderEditor());
function openOrderEditor(){
  const html = `<h3>Новий наряд</h3><div style="display:flex;flex-direction:column;gap:8px"><label>Клієнт</label><select id="o-client" class="input">${state.clients.map(c=>`<option value="${c.id}">${c.name} (${(c.cars||[])[0]?c.cars[0].plate:''})</option>`).join('')}</select><label>Тип</label><select id="o-type" class="input"><option value="робота">Виконані роботи</option><option value="запчастини">Запчастини</option></select><label>Позиції</label><div id="o-items"></div><div style="display:flex;justify-content:flex-end;gap:8px"><button id="add-o-item" class="btn ghost">Додати позицію</button><button id="save-o" class="btn">Зберегти</button></div></div>`;
  openModal(html);
  document.getElementById('add-o-item').addEventListener('click', ()=> addOrderItemRow());
  document.getElementById('save-o').addEventListener('click', ()=>{
    const clientId = document.getElementById('o-client').value; const client = state.clients.find(c=>c.id===clientId);
    const type = document.getElementById('o-type').value; const rows = document.querySelectorAll('.o-row'); const items = [];
    rows.forEach(r=>{ const serviceId = r.querySelector('.o-service')? r.querySelector('.o-service').value : null; const stockId = r.querySelector('.o-stock')? r.querySelector('.o-stock').value : null; const qty = Number(r.querySelector('.o-qty').value||0); const price = Number(r.querySelector('.o-price').value||0); const desc = r.querySelector('.o-desc').value||''; if(stockId && qty>0){ const p = state.stock.find(s=>s.id===stockId); items.push({type:'stock', id:stockId, name:p.name, qty, price:p.price}); } if(serviceId){ const s = state.services.find(ss=>ss.id===serviceId); items.push({type:'service', serviceId, name:s.name, qty:1, price:s.price}); } if(desc && !serviceId && !stockId){ items.push({type:'custom', name:desc, qty:1, price}); } });
    if(items.length===0){ alert('Додайте хоча б одну позицію'); return; }
    const total = items.reduce((s,it)=> s + (it.qty*it.price),0);
    const order = { id:uid('o'), clientId, clientName: client?client.name:'', items, total, type, status:'в роботі', created:Date.now() };
    state.orders.push(order); save(); closeModal(); showToast('Наряд створено');
  });
}
function addOrderItemRow(){ const container = document.getElementById('o-items'); const row = document.createElement('div'); row.className='o-row'; row.style.display='flex'; row.style.gap='8px'; row.style.marginTop='6px'; const stockSel = document.createElement('select'); stockSel.className='o-stock input'; stockSel.innerHTML = `<option value="">— Товар зі складу —</option>` + state.stock.map(s=>`<option value="${s.id}">${s.name} (${s.qty})</option>`).join(''); const servSel = document.createElement('select'); servSel.className='o-service input'; servSel.innerHTML = `<option value="">— Послуга —</option>` + state.services.map(s=>`<option value="${s.id}">${s.name} (${s.price.toFixed(2)} ₴)</option>`).join(''); const qty = document.createElement('input'); qty.type='number'; qty.value=1; qty.className='o-qty input'; qty.style.width='80px'; const price = document.createElement('input'); price.type='number'; price.className='o-price input'; price.style.width='100px'; price.placeholder='Ціна'; const desc = document.createElement('input'); desc.className='o-desc input'; desc.placeholder='Опис'; const btn = document.createElement('button'); btn.className='btn ghost'; btn.textContent='X'; btn.onclick=()=>row.remove(); row.appendChild(stockSel); row.appendChild(servSel); row.appendChild(qty); row.appendChild(price); row.appendChild(desc); row.appendChild(btn); container.appendChild(row); }

// View order
function viewOrder(id){ const o = state.orders.find(x=>x.id===id); if(!o) return; const itemsHtml = (o.items||[]).map(it=>`<tr><td>${it.name}</td><td>${it.qty}</td><td>${(it.price||0).toFixed(2)} ₴</td><td>${((it.qty||0)*(it.price||0)).toFixed(2)} ₴</td></tr>`).join(''); const html = `<h3>Наряд ${o.id}</h3><div class="small">Клієнт: ${o.clientName}</div><div class="card"><table class="table"><thead><tr><th>Назва</th><th>К-ть</th><th>Ціна</th><th>Сума</th></tr></thead><tbody>${itemsHtml}</tbody></table></div><div style="display:flex;justify-content:flex-end;gap:8px"><button id="spend" class="btn">Списати</button><button id="pdf" class="btn ghost">Експорт PDF</button><button data-close class="btn ghost">Закрити</button></div>`; openModal(html); document.getElementById('spend').addEventListener('click', ()=>{ let ok=true; for(const it of (o.items||[])){ if(it.type==='stock'){ const p=state.stock.find(s=>s.id===it.id); if(!p || p.qty < it.qty) ok=false; } } if(!ok){ alert('Недостатньо матеріалів'); return; } for(const it of (o.items||[])){ if(it.type==='stock'){ const p=state.stock.find(s=>s.id===it.id); p.qty -= it.qty; } } o.status='виконано'; save(); closeModal(); showToast('Списано і наряд завершено'); }); document.getElementById('pdf').addEventListener('click', ()=>{ const { jsPDF } = window.jspdf; const doc = new jsPDF(); doc.setFontSize(12); doc.text(`Наряд ${o.id}`,14,20); doc.text(`Клієнт: ${o.clientName}`,14,30); let y=40; (o.items||[]).forEach(it=>{ doc.text(`${it.name} x${it.qty} — ${(it.price||0).toFixed(2)} ₴`,14,y); y+=8; }); doc.text(`Загалом: ${(o.total||0).toFixed(2)} ₴`,14,y+8); doc.save(`order_${o.id}.pdf`); showToast('PDF збережено'); }); }

// Stock editor and take
document.getElementById('btn-add-stock').addEventListener('click', ()=> openStockEditor());
function openStockEditor(id=null){ const p = id ? state.stock.find(x=>x.id===id) : null; const html = `<h3>${p?'Редагувати товар':'Додати товар'}</h3><div style="display:flex;flex-direction:column;gap:8px"><input id="p-name" class="input" placeholder="Назва" value="${p?p.name:''}"><div style="display:flex;gap:8px"><input id="p-qty" class="input" placeholder="Кількість" value="${p?p.qty:0}"><input id="p-min" class="input" placeholder="Мінімум" value="${p?p.min:1}"><input id="p-price" class="input" placeholder="Ціна" value="${p?p.price:0}"></div><div style="display:flex;justify-content:flex-end;gap:8px"><button id="save-p" class="btn">Зберегти</button><button data-close class="btn ghost">Відмінити</button></div></div>`; openModal(html); document.getElementById('save-p').addEventListener('click', ()=>{ const name=document.getElementById('p-name').value.trim(); const qty=Number(document.getElementById('p-qty').value||0); const min=Number(document.getElementById('p-min').value||1); const price=Number(document.getElementById('p-price').value||0); if(!name){ alert('Назва потрібна'); return; } if(p){ Object.assign(p,{name,qty,min,price}); showToast('Товар оновлено'); } else { state.stock.push({id:uid('p'), name, qty, min, price}); showToast('Товар додано'); } save(); closeModal(); }); }

function openStockTake(id){ const p = state.stock.find(x=>x.id===id); if(!p) return; const html = `<h3>Списати: ${p.name}</h3><div style="display:flex;flex-direction:column;gap:8px"><input id="take-q" class="input" type="number" value="1"><div style="display:flex;justify-content:flex-end;gap:8px"><button id="do-take" class="btn">Списати</button><button data-close class="btn ghost">Відмінити</button></div></div>`; openModal(html); document.getElementById('do-take').addEventListener('click', ()=>{ const q=Number(document.getElementById('take-q').value||0); if(q<=0){ alert('Невірна кількість'); return; } if(q>p.qty){ alert('Недостатньо'); return; } p.qty -= q; save(); closeModal(); showToast('Списано'); }); }

// Delegated clicks for edit buttons created dynamically
document.body.addEventListener('click', (e)=>{ const el=e.target.closest('[data-action]'); if(!el) return; const action=el.dataset.action, id=el.dataset.id; if(action==='edit-stock') openStockEditor(id); if(action==='take-stock') openStockTake(id); });

// Export / Import / Backup
document.getElementById('export-json').addEventListener('click', ()=>{ const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='fixiki_v3_1_export.json'; a.click(); showToast('Експортовано'); });
document.getElementById('import-json').addEventListener('click', ()=>{ const inp=document.createElement('input'); inp.type='file'; inp.accept='.json'; inp.onchange=e=>{ const f=e.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ try{ const imp=JSON.parse(r.result); if(imp.clients){ state=imp; save(); showToast('Імпортовано'); } else alert('Невірний формат'); }catch(err){ alert('Помилка імпорту'); } }; r.readAsText(f); }; inp.click(); });
document.getElementById('backup-zip').addEventListener('click', ()=>{ // create a simple ZIP via filesaver approach not available; instead export json
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='fixiki_v3_1_backup.json'; a.click(); showToast('Резервна копія JSON створена'); });

// Init
load();
document.getElementById('greeting').textContent = 'Ви успішно увійшли в CRM систему СТО Фіксики';
renderAll();
