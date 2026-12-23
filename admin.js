'use strict';

const byId = id => document.getElementById(id);
const login = byId('adminLogin');
const panel = byId('adminPanel');
const notice = byId('adminNotice');
const detailNotice = byId('adminDetailNotice');
const statusText = { pending:'Նոր հայտ', confirmed:'Հաստատված է', preparing:'Պատրաստվում է', completed:'Ավարտված է', cancelled:'Չեղարկված է' };
const orderTransitions = {pending:['confirmed','cancelled'],confirmed:['preparing','completed','cancelled'],preparing:['completed','cancelled'],completed:[],cancelled:[]};
let activeView = 'orders';
const dateFmt = new Intl.DateTimeFormat('hy-AM', {
  year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Yerevan'
});
const money = amount => amount === null ? '—' : amount.toLocaleString('hy-AM') + ' դրամ';
function date(value) {
  if (!value) return '—';
  const parts = Object.fromEntries(dateFmt.formatToParts(new Date(value)).map(part => [part.type,part.value]));
  return parts.day + '.' + parts.month + '.' + parts.year + ' ' + parts.hour + ':' + parts.minute;
}
const labels = new Map();
let auth;
let page = 0;
let chosen;
let busy = false;
let sessionEpoch = 0;
let visibleOrders = [];
let filters = {};

function element(tag, value) {
  const el = document.createElement(tag);
  el.textContent = value;
  return el;
}

function clear() {
  sessionEpoch++;
  chosen = undefined;
  visibleOrders = [];
  filters = {};
  page = 0;
  byId('adminFilters').reset();
  selectSummary('');
  showSummary(null);
  byId('adminExport').disabled = true;
  byId('adminRows').replaceChildren();
  byId('adminDetailContent').replaceChildren();
  detailNotice.textContent = 'Ընտրիր պատվերը ցանկից։';
  byId('adminStatusActions').hidden = true;
  activeView = 'orders';
  switchView('orders');
  catalogGifts = [];
  giftForm.reset();
  giftForm.hidden = true;
  panel.hidden = true;
}

async function api(query = '', options = {}) {
  const { data } = await auth.auth.getSession();
  if (!data.session) throw Object.assign(new Error(), { status:401 });
  const response = await fetch('/api/admin/orders' + query, {
    ...options, cache:'no-store',
    headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + data.session.access_token }
  });
  if (!response.ok) {
    const error = await response.json().catch(()=>({}));
    throw Object.assign(new Error(), {status:response.status,code:error.error});
  }
  return response.json();
}

function showError(error, area = notice) {
  if (error.status === 401 || error.status === 403) {
    clear();
    login.hidden = false;
    notice.textContent = 'Այս էջը հասանելի է միայն ադմինիստրատորին։';
  } else {
    if (error.code === 'out_of_stock') { area.textContent='Հայտը հաստատել հնարավոր չէ․ ապրանքի մնացորդը բավարար չէ։'; return; }
    if (error.code === 'missing_items') { area.textContent='Այս հին հայտի ապրանքների տվյալները պետք է ճշտել։'; return; }
    if (error.status === 400) {
      area.textContent = 'Ստուգիր հայտի համարը և ամսաթվերի միջակայքը։';
      return;
    }
    area.textContent = error.status === 409
      ? 'Հայտն արդեն փոխվել է։ Նորից բացիր մանրամասները։'
      : 'Չհաջողվեց բեռնել կամ պահպանել տվյալները։ Փորձիր նորից։';
  }
}

function showSummary(counts) {
  const values = counts ? [Object.values(counts).reduce((sum,value)=>sum+value,0),counts.pending,counts.confirmed,counts.pending] : ['—','—','—','—'];
  ['summaryAll','summaryPending','summaryConfirmed','navPending'].forEach((id,index) => {
    byId(id).textContent = String(values[index]);
  });
}

function selectSummary(status) {
  for (const button of document.querySelectorAll('[data-admin-summary]')) {
    button.setAttribute('aria-pressed', String(button.dataset.adminSummary === status));
  }
}

function applyFilters() {
  if (busy) return;
  const formValues = {
    q:byId('adminQuery').value.trim(), status:byId('adminStatus').value,
    from:byId('adminFrom').value, until:byId('adminUntil').value, sort:byId('adminSort').value
  };
  selectSummary(formValues.status);
  filters = Object.fromEntries(Object.entries(formValues).filter(([,value]) => value));
  page = 0;
  void runLoad(false);
}

function exportCsv() {
  if (!visibleOrders.length) return;
  const quote = value => '"' + String(value ?? '').replaceAll('"','""') + '"';
  const rows = [
    ['Հայտի համար','Երևանի ամսաթիվ և ժամ','Գումար (AMD)','Կարգավիճակ','Հաստատման ժամ'],
    ...visibleOrders.map(order => [
      order.id,date(order.created_at),order.amount_amd,statusText[order.status],date(order.confirmed_at)
    ])
  ];
  const blob = new Blob(['\uFEFF' + rows.map(row => row.map(quote).join(',')).join('\r\n')], {
    type:'text/csv;charset=utf-8'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'mi-pah-orders-page-' + (page + 1) + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}

async function load(refreshSummary = true) {
  const epoch = sessionEpoch;
  notice.textContent = '';
  byId('adminExport').disabled = true;
  const params = new URLSearchParams({...filters,page:String(page)});
  const counts = refreshSummary ? api('?view=summary').catch(() => null) : Promise.resolve(null);
  const { orders, next } = await api('?' + params);
  if (epoch !== sessionEpoch) return;
  visibleOrders = orders;
  byId('adminExport').disabled = orders.length === 0;
  if (refreshSummary) void counts.then(result => {
    if (epoch === sessionEpoch) showSummary(result?.counts ?? null);
  });
  const rows = orders.map(order => {
    const row = document.createElement('tr');
    const open = element('button', 'Դիտել');
    open.type = 'button';
    open.setAttribute('aria-label', 'Դիտել հայտը ' + order.id.slice(0,8));
    open.onclick = () => void openOrder(order.id);
    const action = document.createElement('td');
    action.append(open);
    const badge = element('span',statusText[order.status]);
    badge.className = 'adminBadge ' + order.status;
    const state = document.createElement('td');
    state.append(badge);
    row.append(element('td',order.id.slice(0,8)),element('td',date(order.created_at)),
      element('td',money(order.amount_amd)),state,action);
    return row;
  });
  byId('adminRows').replaceChildren(...rows);
  byId('adminEmpty').hidden = rows.length > 0;
  byId('adminPrev').disabled = page === 0;
  byId('adminNext').disabled = !next;
  byId('adminPageNumber').textContent = String(page + 1);
  login.hidden = true;
  panel.hidden = false;
  byId('adminLogout').hidden = false;
}

async function runLoad(refreshSummary = true) {
  if (busy) return;
  busy = true;
  try { await load(refreshSummary); } catch (error) { showError(error); }
  finally { busy = false; }
  if(!panel.hidden && activeView==='orders' && !chosen && visibleOrders.length) await openOrder(visibleOrders[0].id);
}

async function openOrder(id) {
  if (busy) return;
  busy = true;
  const epoch = sessionEpoch;
  chosen = undefined;
  const content = byId('adminDetailContent');
  content.replaceChildren();
  detailNotice.textContent = 'Բեռնվում է…';
  byId('adminStatusActions').hidden = true;
  try {
    const {order, items, contact} = await api('?id=' + encodeURIComponent(id));
    if (epoch !== sessionEpoch || activeView !== 'orders') return;
    chosen = order;
    content.append(element('p',order.id),element('p',statusText[order.status] + ' · ' + money(order.amount_amd)),
      element('p','Ստեղծվել է · ' + date(order.created_at)),
      element('p','Հաստատվել է · ' + date(order.confirmed_at)));
    const lines = document.createElement('ul');
    for (const item of items) lines.append(element('li',
      (item.gifts?.names?.[0] ?? labels.get(item.gift_id) ?? '#' + item.gift_id) + ' × ' + item.quantity + ' · ' + money(item.unit_price_amd)));
    if (items.length) content.append(lines);
    else if (order.gift_id !== null) content.append(element('p',labels.get(order.gift_id) ?? '#' + order.gift_id));
    if (contact?.bundle) {
      content.append(element('h3','Նվերների փաթեթ'));
      const gifts = element('ul');
      for (const gift of contact.bundle.gifts) gifts.append(element('li', gift.name));
      content.append(gifts, element('h3','Ստացողներ'));
      const recipients = element('ol');
      for (const person of contact.bundle.recipients) {
        recipients.append(element('li', [person.name, person.phone, person.address].join(' · ')));
      }
      content.append(recipients);
    } else if (!items.length && order.gift_id === null) content.append(element('p','Միջոցառման հայտ'));
    content.append(element('h3','Կապի տվյալներ'));
    if (contact) {
      for (const value of [contact.name,contact.phone,contact.note]) {
        if (typeof value === 'string' && value) content.append(element('p',value));
      }
    } else content.append(element('p','Կապի տվյալներն այս հայտի համար հասանելի չեն։'));
    const next = orderTransitions[order.status] || [];
    byId('adminOrderTransition').replaceChildren(catalogOption('Ընտրել նոր կարգավիճակը',''),...next.map(status=>catalogOption(statusText[status],status)));
    byId('adminStatusActions').hidden = !next.length;
    byId('adminSaveStatus').disabled = true;
    detailNotice.textContent = '';
  } catch (error) { showError(error,detailNotice); }
  finally { busy = false; }
}

async function change(to) {
  if (!chosen || busy || !orderTransitions[chosen.status]?.includes(to)) return;
  if (to === 'cancelled' && !window.confirm('Չեղարկե՞լ այս հայտը։')) return;
  busy = true;
  const id = chosen.id;
  let updated = false;
  try {
    await api('',{method:'PATCH',body:JSON.stringify({id:chosen.id,from:chosen.status,to})});
    page = 0;
    await load();
    updated = true;
    notice.textContent = 'Հայտի կարգավիճակը պահպանվեց։';
  } catch (error) { showError(error,detailNotice); }
  finally { busy = false; }
  if(updated) { await openOrder(id); void loadCatalog(); }
}

login.onsubmit = async event => {
  event.preventDefault();
  if (!auth || busy) return;
  busy = true;
  try {
    const {error} = await auth.auth.signInWithPassword({
      email:byId('adminEmail').value.trim(),password:byId('adminPassword').value
    });
    if (error) {
      const feedback = {
        invalid_credentials: 'Էլ․ հասցեն կամ գաղտնաբառը սխալ է։ Անհրաժեշտության դեպքում վերականգնիր գաղտնաբառը։',
        email_not_confirmed: 'Նախ հաստատիր էլ․ հասցեն ստացած նամակով։',
        over_request_rate_limit: 'Չափազանց շատ փորձեր են արվել։ Սպասիր և փորձիր նորից։'
      };
      notice.textContent = feedback[error.code] ?? 'Չհաջողվեց մուտք գործել։ Փորձիր նորից։';
      return;
    }
    byId('adminPassword').value = '';
    byId('adminLogout').hidden = false;
    await load();
    if(!panel.hidden) void loadCatalog();
  } catch(error) { showError(error); }
  finally { busy = false; }
  if(!panel.hidden&&visibleOrders.length)await openOrder(visibleOrders[0].id);
};

byId('adminLogout').onclick = async () => {
  clear();
  login.hidden = false;
  byId('adminLogout').hidden = true;
  notice.textContent = '';
  const {error} = await auth.auth.signOut();
  if (error) showError(error);
};
byId('adminRefresh').onclick = () => void runLoad();
byId('adminFilters').onsubmit = event => { event.preventDefault(); applyFilters(); };
byId('adminClear').onclick = () => { if (!busy) { byId('adminFilters').reset(); applyFilters(); } };
byId('adminExport').onclick = exportCsv;
for (const button of document.querySelectorAll('[data-admin-summary]')) {
  button.onclick = () => {
    if (busy) return;
    byId('adminStatus').value = button.dataset.adminSummary;
    applyFilters();
  };
}
byId('adminPrev').onclick = () => { if (!busy && page > 0) { page--; void runLoad(false); } };
byId('adminNext').onclick = () => { if (!busy) { page++; void runLoad(false); } };
byId('adminOrderTransition').onchange = () => {byId('adminSaveStatus').disabled=!byId('adminOrderTransition').value;};
byId('adminSaveStatus').onclick = () => void change(byId('adminOrderTransition').value);

async function start() {
  try {
    const response = await fetch('/api/auth-config');
    if (!response.ok || !window.supabase) throw new Error();
    const {url,key} = await response.json();
    auth = window.supabase.createClient(url,key);
    auth.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') {
        clear();
        login.hidden = false;
        byId('adminLogout').hidden = true;
      }
    });
    void fetch('/api/orders').then(result => result.ok ? result.json() : [])
      .then(items => { for (const item of items) labels.set(item.id,item.names[0]); }).catch(() => {});
    const {data} = await auth.auth.getSession();
    if (data.session) {
      byId('adminLogout').hidden = false;
      await runLoad();
      if(!panel.hidden) void loadCatalog();
    }
  } catch(error) { showError(error); }
}
const catalogNotice = byId('adminCatalogNotice');
const inventoryNotice = byId('adminInventoryNotice');
const giftForm = byId('adminGiftForm');
const giftPicker = byId('adminGiftPick');
const giftNameFields = ['giftNameHy', 'giftNameEn', 'giftNameRu'].map(byId);
let catalogGifts = [];
let catalogOccasions = [];
let catalogBusy = false;
let stockPreviewId;

function catalogOption(label, value) {
  const option = element('option', label);
  option.value = value;
  return option;
}

function selectGift(id = '') {
  const gift = catalogGifts.find(item => item.id === id);
  giftPicker.value = gift?.id ?? '';
  byId('adminGiftHeading').textContent = gift ? 'Խմբագրել ապրանքը' : 'Նոր ապրանք';
  giftNameFields.forEach((field, index) => { field.value = gift?.names[index] ?? ''; });
  byId('giftPrice').value = gift?.price_amd ?? '';
  byId('giftOccasion').value = gift?.category_id ?? '';
  byId('giftRecipient').value = gift?.recipient ?? 0;
  byId('giftImage').value = gift?.image_url ?? '';
  byId('newGiftStock').hidden = Boolean(gift);
  byId('giftStock').value = '0';
  byId('adminArchiveGift').hidden = !gift;
  byId('adminArchiveGift').textContent = gift?.archived ? 'Վերականգնել' : 'Հեռացնել կայքից';
  giftForm.hidden = false;
}

function switchView(view) {
  activeView = view;
  byId('adminOrdersView').hidden = view !== 'orders';
  byId('adminCatalog').hidden = view !== 'catalog';
  byId('adminInventory').hidden = view !== 'inventory';
  for (const button of document.querySelectorAll('[data-admin-view]')) {
    if(button.dataset.adminView===view)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  }
}

function stockLabel(gift) {
  if (gift.archived) return ['Հեռացված','cancelled'];
  if (gift.stock_quantity === 0) return ['Առկա չէ','cancelled'];
  if (gift.stock_quantity == null) return ['Չսահմանված','pending'];
  if (gift.stock_quantity <= 3) return ['Քիչ է','pending'];
  return ['Առկա է','confirmed'];
}

function stockBadge(gift) {
  const [label,style]=stockLabel(gift);const badge=element('span',label);badge.className='adminBadge '+style;return badge;
}

function occasionName(id) {return catalogOccasions.find(item=>item.id===id)?.names[0]??'#'+id;}
function imageFor(gift) {
  if(gift.image_url?.startsWith('https://') && !(gift.id===70 && gift.image_url.includes('deploy-preview-12--mi-pah.netlify.app/assets/festive-socks.jpg')))return gift.image_url;
  return gift.id>=0&&gift.id<71 ? 'assets/gifts/'+String(gift.id+1).padStart(2,'0')+'.jpg' : '';
}

function giftLabel(gift) {
  const box=document.createElement('div');box.className='adminGiftLabel';
  const url=imageFor(gift);const image=url?document.createElement('img'):element('span',gift.icon||'🎁');
  if(url){image.src=url;image.alt='';image.loading='lazy';}else image.className='adminGiftIcon';
  const text=document.createElement('div');text.append(element('strong',gift.names[0]),element('small',occasionName(gift.category_id)));box.append(image,text);return box;
}

function filteredGifts(view) {
  const search=byId(view==='catalog'?'adminGiftSearch':'adminInventorySearch').value.toLowerCase().trim();
  const category=byId(view==='catalog'?'adminCategoryFilter':'adminInventoryCategory').value;
  return catalogGifts.filter(gift=>(!gift.archived||view==='catalog'&&byId('adminShowArchived').checked)
    && (!category||String(gift.category_id)===category) && gift.names.some(name=>name.toLowerCase().includes(search)));
}

function renderCatalogRows() {
  const rows=filteredGifts('catalog').map(gift=>{
    const row=document.createElement('tr');const name=document.createElement('td');name.append(giftLabel(gift));
    const status=document.createElement('td');status.append(stockBadge(gift));
    const action=document.createElement('td');const edit=element('button','Խմբագրել');edit.type='button';edit.onclick=()=>selectGift(gift.id);action.append(edit);
    row.append(name,element('td',money(gift.price_amd)),status,action);return row;
  });
  byId('adminGiftRows').replaceChildren(...rows);
  byId('adminCatalogCount').textContent=catalogGifts.filter(gift=>!gift.archived).length+' ակտիվ ապրանք';
}

function showCustomerPreview(id) {
  const gift=catalogGifts.find(item=>item.id===id&&!item.archived);const root=byId('adminCustomerPreview');root.replaceChildren();
  if(!gift){root.append(element('p','Ընտրիր ապրանքը։'));return;}
  stockPreviewId=id;const url=imageFor(gift);const visual=url?document.createElement('img'):element('div',gift.icon||'🎁');
  visual.className='adminCustomerImage';if(url){visual.src=url;visual.alt=gift.names[0];}
  const order=element('button',gift.stock_quantity===0?'Առկա չէ':'Պատվիրել');order.className='primary';order.type='button';order.disabled=gift.stock_quantity===0;
  const hint=element('p',gift.stock_quantity===0?'Այս ապրանքը ժամանակավորապես առկա չէ։':'Հաճախորդը կարող է պատվիրել այս ապրանքը։');
  if(gift.stock_quantity===0)hint.className='stockUnavailable';
  root.append(visual,element('h3',gift.names[0]),element('p',money(gift.price_amd)),stockBadge(gift),hint,order);
  order.onclick=()=>{inventoryNotice.textContent='Ապրանքը հասանելի է պատվիրելու համար։';};
}

function renderInventoryRows() {
  const active=catalogGifts.filter(gift=>!gift.archived);
  const out=active.filter(gift=>gift.stock_quantity===0).length;
  byId('navOutOfStock').textContent=String(out);byId('adminOutCount').textContent=String(out);
  byId('adminAvailableCount').textContent=String(active.length-out);byId('adminLowCount').textContent=String(active.filter(gift=>gift.stock_quantity>0&&gift.stock_quantity<=3).length);
  const rows=filteredGifts('inventory').map(gift=>{
    const row=document.createElement('tr'); const title=document.createElement('td');const select=element('button','');select.type='button';select.className='adminGiftSelect';select.append(giftLabel(gift));select.onclick=()=>showCustomerPreview(gift.id);title.append(select,stockBadge(gift));
    const quantity=document.createElement('td'), input=document.createElement('input');input.type='number';input.min='0';input.max='2147483647';input.step='1';input.placeholder='Չսահմանված';input.value=gift.stock_quantity??'';input.setAttribute('aria-label',gift.names[0]+' քանակ');quantity.append(input);
    const action=document.createElement('td'), save=element('button','Պահպանել');save.type='button';save.onclick=()=>{
      if(!input.checkValidity())return;
      const value=input.value===''?null:input.valueAsNumber;
      void updateInventory(gift,{stock_quantity:value,expected_stock:gift.stock_quantity??null},inventoryNotice);
    };action.append(save);row.append(title,quantity,action);return row;
  });
  byId('adminStockRows').replaceChildren(...rows);
  const chosen=active.find(gift=>gift.id===stockPreviewId)??active.find(gift=>gift.stock_quantity===0)??active[0];showCustomerPreview(chosen?.id);
}

function renderCatalog() {renderCatalogRows();renderInventoryRows();}

async function loadCatalog() {
  if (catalogBusy) return;
  const epoch = sessionEpoch;
  catalogBusy = true;
  try {
    const { gifts, occasions } = await api('?view=catalog');
    if (epoch !== sessionEpoch) return;
    catalogGifts = gifts;
    catalogOccasions = occasions;
    for(const gift of gifts)labels.set(gift.id,gift.names[0]);
    byId('giftOccasion').replaceChildren(catalogOption('Ընտրել առիթը', ''),
      ...occasions.map(occasion => catalogOption(occasion.names[0], occasion.id)));
    for(const id of ['adminCategoryFilter','adminInventoryCategory']){
      const field=byId(id), value=field.value;field.replaceChildren(catalogOption('Բոլոր բաժինները',''),...occasions.map(item=>catalogOption(item.names[0],item.id)));field.value=value;
    }
    selectGift(giftPicker.value===''?undefined:Number(giftPicker.value));renderCatalog();
  } catch (error) {
    if (error.status === 401 || error.status === 403) showError(error);
    else (activeView==='inventory'?inventoryNotice:catalogNotice).textContent = 'Չհաջողվեց բեռնել կատալոգը։';
  } finally { catalogBusy = false; }
}

for(const button of document.querySelectorAll('[data-admin-view]'))button.onclick=()=>{
  switchView(button.dataset.adminView);if(activeView==='orders')void runLoad();else void loadCatalog();
};
byId('adminAddGift').onclick=()=>{catalogNotice.textContent='';selectGift();};
byId('adminGiftSearch').oninput=renderCatalogRows;byId('adminCategoryFilter').onchange=renderCatalogRows;byId('adminShowArchived').onchange=renderCatalogRows;
byId('adminInventorySearch').oninput=renderInventoryRows;byId('adminInventoryCategory').onchange=renderInventoryRows;

async function updateInventory(gift,changes,area) {
  if(catalogBusy)return;catalogBusy=true;const epoch=sessionEpoch;
  try{
    const response=await api('?view=inventory',{method:'PATCH',body:JSON.stringify({id:gift.id,...changes})});
    if(epoch!==sessionEpoch)return;
    catalogGifts=catalogGifts.map(item=>item.id===response.gift.id?response.gift:item);
    stockPreviewId=response.gift.id;renderCatalog();
    if(activeView==='catalog')selectGift(response.gift.id);
    area.textContent=changes.archived===true?'Ապրանքը հեռացվեց կայքից։':changes.archived===false?'Ապրանքը վերականգնվեց։':'Մնացորդը պահպանվեց։';
  }catch(error){showError(error,area);if(error.code==='stale'){catalogBusy=false;await loadCatalog();}}
  finally{catalogBusy=false;}
}

byId('adminArchiveGift').onclick=()=>{
  const gift=catalogGifts.find(item=>item.id===Number(giftPicker.value));if(!gift)return;
  if(!gift.archived&&!window.confirm('Հեռացնե՞լ ապրանքը ցուցափեղկից։'))return;
  void updateInventory(gift,{archived:!gift.archived},catalogNotice);
};

giftForm.onsubmit = async event => {
  event.preventDefault();
  if (catalogBusy) return;
  const epoch = sessionEpoch;
  const editing = giftPicker.value !== '';
  const payload = {
    names: giftNameFields.map(field => field.value.trim()),
    price_amd: Number(byId('giftPrice').value),
    category_id: Number(byId('giftOccasion').value),
    recipient: Number(byId('giftRecipient').value),
    image_url: byId('giftImage').value.trim()
  };
  if (editing) payload.id = Number(giftPicker.value);
  else payload.stock_quantity=byId('giftStock').value===''?null:byId('giftStock').valueAsNumber;
  catalogBusy = true;
  giftPicker.disabled = true;
  byId('saveAdminGift').disabled = true;
  catalogNotice.textContent = '';
  try {
    const {gift} = await api('?view=catalog', {method: editing ? 'PATCH' : 'POST', body: JSON.stringify(payload)});
    if (epoch !== sessionEpoch) return;
    if (editing) catalogGifts = catalogGifts.map(item => item.id === gift.id ? gift : item);
    else catalogGifts.push(gift);
    labels.set(gift.id, gift.names[0]);
    selectGift(gift.id);renderCatalog();
    catalogNotice.textContent = 'Նվերը պահպանվել է։';
  } catch (error) {
    if (error.status === 401 || error.status === 403) showError(error);
    else catalogNotice.textContent = error.status === 400
      ? 'Ստուգիր անվանումները, գինը, առիթը և նկարի HTTPS հղումը։'
      : 'Չհաջողվեց պահպանել նվերը։';
  } finally {
    catalogBusy = false;
    giftPicker.disabled = false;
    byId('saveAdminGift').disabled = false;
  }
};

void start();
