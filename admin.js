'use strict';

const byId = id => document.getElementById(id);
const login = byId('adminLogin');
const panel = byId('adminPanel');
const details = byId('adminDetails');
const notice = byId('adminNotice');
const detailNotice = byId('adminDetailNotice');
const statusText = { pending:'Սպասում է', confirmed:'Հաստատված է', cancelled:'Չեղարկված է' };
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
  if (details.open) details.close();
  if (catalogDialog.open) catalogDialog.close();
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
  if (!response.ok) throw Object.assign(new Error(), { status:response.status });
  return response.json();
}

function showError(error, area = notice) {
  if (error.status === 401 || error.status === 403) {
    clear();
    login.hidden = false;
    notice.textContent = 'Այս էջը հասանելի է միայն ադմինիստրատորին։';
  } else {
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
  const values = counts ? [counts.pending + counts.confirmed + counts.cancelled,
    counts.pending, counts.confirmed, counts.cancelled] : ['—','—','—','—'];
  ['summaryAll','summaryPending','summaryConfirmed','summaryCancelled'].forEach((id,index) => {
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
}

async function openOrder(id) {
  if (busy) return;
  busy = true;
  const epoch = sessionEpoch;
  chosen = undefined;
  const content = byId('adminDetailContent');
  content.replaceChildren();
  detailNotice.textContent = 'Բեռնվում է…';
  byId('adminConfirm').hidden = true;
  byId('adminCancel').hidden = true;
  if (!details.open) details.showModal();
  try {
    const {order, items, contact} = await api('?id=' + encodeURIComponent(id));
    if (epoch !== sessionEpoch || !details.open) return;
    chosen = order;
    content.append(element('p',order.id),element('p',statusText[order.status] + ' · ' + money(order.amount_amd)),
      element('p','Ստեղծվել է · ' + date(order.created_at)),
      element('p','Հաստատվել է · ' + date(order.confirmed_at)));
    const lines = document.createElement('ul');
    for (const item of items) lines.append(element('li',
      (labels.get(item.gift_id) ?? '#' + item.gift_id) + ' × ' + item.quantity + ' · ' + money(item.unit_price_amd)));
    if (items.length) content.append(lines);
    else if (order.gift_id !== null) content.append(element('p',labels.get(order.gift_id) ?? '#' + order.gift_id));
    else if (contact?.bundle) {
      content.append(element('h3','Նվերների փաթեթ'));
      const gifts = element('ul');
      for (const gift of contact.bundle.gifts) gifts.append(element('li', gift.name));
      content.append(gifts, element('h3','Ստացողներ'));
      const recipients = element('ol');
      for (const person of contact.bundle.recipients) {
        recipients.append(element('li', [person.name, person.phone, person.address].join(' · ')));
      }
      content.append(recipients);
    } else content.append(element('p','Միջոցառման հայտ'));
    content.append(element('h3','Կապի տվյալներ'));
    if (contact) {
      for (const value of [contact.name,contact.phone,contact.note]) {
        if (typeof value === 'string' && value) content.append(element('p',value));
      }
    } else content.append(element('p','Կապի տվյալներն այս հայտի համար հասանելի չեն։'));
    byId('adminConfirm').hidden = order.status !== 'pending';
    byId('adminCancel').hidden = order.status === 'cancelled';
    detailNotice.textContent = '';
  } catch (error) { showError(error,detailNotice); }
  finally { busy = false; }
}

async function change(to) {
  if (!chosen || busy) return;
  if (to === 'cancelled' && !window.confirm('Չեղարկե՞լ այս հայտը։')) return;
  busy = true;
  try {
    await api('',{method:'PATCH',body:JSON.stringify({id:chosen.id,from:chosen.status,to})});
    details.close();
    page = 0;
    await load();
    notice.textContent = 'Հայտի կարգավիճակը պահպանվեց։';
  } catch (error) { showError(error,detailNotice); }
  finally { busy = false; }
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
  } catch(error) { showError(error); }
  finally { busy = false; }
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
byId('adminClose').onclick = () => details.close();
details.addEventListener('close', () => {
  chosen = undefined;
  byId('adminDetailContent').replaceChildren();
});
byId('adminConfirm').onclick = () => void change('confirmed');
byId('adminCancel').onclick = () => void change('cancelled');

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
    }
  } catch(error) { showError(error); }
}
const catalogDialog = byId('adminCatalog');
const catalogNotice = byId('adminCatalogNotice');
const giftForm = byId('adminGiftForm');
const giftPicker = byId('adminGiftPick');
const giftNameFields = ['giftNameHy', 'giftNameEn', 'giftNameRu'].map(byId);
let catalogGifts = [];
let catalogBusy = false;

function catalogOption(label, value) {
  const option = element('option', label);
  option.value = value;
  return option;
}

function selectGift() {
  const gift = giftPicker.value === '' ? undefined : catalogGifts.find(item => item.id === Number(giftPicker.value));
  giftNameFields.forEach((field, index) => { field.value = gift?.names[index] ?? ''; });
  byId('giftPrice').value = gift?.price_amd ?? '';
  byId('giftOccasion').value = gift?.category_id ?? '';
  byId('giftRecipient').value = gift?.recipient ?? 0;
  byId('giftImage').value = gift?.image_url ?? '';
}

function renderGiftPicker(id = '') {
  giftPicker.replaceChildren(catalogOption('Ավելացնել նոր նվեր', ''),
    ...catalogGifts.map(gift => catalogOption(gift.names[0], gift.id)));
  giftPicker.value = id;
  selectGift();
}

byId('openAdminCatalog').onclick = async () => {
  if (catalogBusy) return;
  const epoch = sessionEpoch;
  catalogBusy = true;
  catalogNotice.textContent = 'Բեռնվում է…';
  giftForm.hidden = true;
  catalogDialog.showModal();
  try {
    const { gifts, occasions } = await api('?view=catalog');
    if (epoch !== sessionEpoch || !catalogDialog.open) return;
    catalogGifts = gifts;
    byId('giftOccasion').replaceChildren(catalogOption('Ընտրել առիթը', ''),
      ...occasions.map(occasion => catalogOption(occasion.names[0], occasion.id)));
    renderGiftPicker();
    giftForm.hidden = false;
    catalogNotice.textContent = '';
  } catch (error) {
    if (error.status === 401 || error.status === 403) showError(error);
    else catalogNotice.textContent = 'Չհաջողվեց բեռնել կատալոգը։';
  } finally { catalogBusy = false; }
};
byId('closeAdminCatalog').onclick = () => catalogDialog.close();
giftPicker.onchange = () => { catalogNotice.textContent = ''; selectGift(); };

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
  catalogBusy = true;
  giftPicker.disabled = true;
  byId('saveAdminGift').disabled = true;
  catalogNotice.textContent = '';
  try {
    const {gift} = await api('?view=catalog', {method: editing ? 'PATCH' : 'POST', body: JSON.stringify(payload)});
    if (epoch !== sessionEpoch || !catalogDialog.open) return;
    if (editing) catalogGifts = catalogGifts.map(item => item.id === gift.id ? gift : item);
    else catalogGifts.push(gift);
    labels.set(gift.id, gift.names[0]);
    renderGiftPicker(gift.id);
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
