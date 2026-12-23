'use strict';

const accountCopy = {
  hy: ['Հաշիվ','Զամբյուղ','Ավելացնել զամբյուղում','Մուտք գործել','Գրանցվել','Ելք','Էլ․ հասցե','Գաղտնաբառ','Վերականգնել գաղտնաբառը','Ստուգիր էլ․ փոստդ։','Գործողությունը չհաջողվեց։ Փորձիր նորից։','Զամբյուղը դատարկ է։','Հեռացնել','Քանակ','Ուղարկել պատվերի հայտը','Անուն','Հեռախոս','Նշում','Պատվերն ընդունվեց։','Իմ պատվերները','Պահպանել նոր գաղտնաբառը','Ընդամենը','Զամբյուղն օգտագործելու համար մուտք գործիր։','Սպասում է','Հաստատված է','Չեղարկված է'],
  en: ['Account','Cart','Add to cart','Sign in','Create account','Sign out','Email','Password','Reset password','Check your email.','Something went wrong. Please try again.','Your cart is empty.','Remove','Quantity','Submit order request','Name','Phone','Note','Your order was received.','My orders','Save new password','Total','Sign in to use your cart.','Pending','Confirmed','Cancelled'],
  ru: ['Аккаунт','Корзина','В корзину','Войти','Регистрация','Выйти','Эл. почта','Пароль','Восстановить пароль','Проверьте электронную почту.','Не удалось выполнить действие. Попробуйте снова.','Корзина пуста.','Удалить','Количество','Отправить заявку','Имя','Телефон','Комментарий','Заявка принята.','Мои заказы','Сохранить новый пароль','Итого','Войдите, чтобы пользоваться корзиной.','Ожидает','Подтверждён','Отменён']
};
const accountText = index => accountCopy[lang][index];
let accountClient;
let accountSession;
let accountLoading;
let recoveryMode = false;
let cartBusy = false;
let cartUnavailable = false;
let cartRequestId;

const accountDialog = $('accountDialog');
const cartDialog = $('cartDialog');
const accountForm = $('accountForm');
const cartForm = $('cartForm');
const show = dialog => { if (!dialog.open) dialog.showModal(); };
const message = (id, index) => { $(id).textContent = index === null ? '' : accountText(index); };
const catalogItem = id => data.find((gift, index) => (gift[5] ?? index) === id);
const callbackURL = () => new URL(location.pathname, location.origin).href;

function updateAccountLabels() {
  const labels = {
    accountButton:0, cartButton:1, accountTitle:0, cartTitle:1, signIn:3, signUp:4,
    signOut:5, accountEmailLabel:6, accountPasswordLabel:7, resetPassword:8,
    checkoutCart:14, cartNameLabel:15, cartPhoneLabel:16, cartNoteLabel:17,
    ordersTitle:19, savePassword:20
  };
  for (const [id, index] of Object.entries(labels)) $(id).textContent = accountText(index);
  for (const button of document.querySelectorAll('[data-add-gift]')) button.textContent = button.disabled ? unavailableText() : accountText(2);
}

async function initAccount() {
  if (accountLoading) return accountLoading;
  accountLoading = (async () => {
    const response = await fetch('/api/auth-config');
    if (!response.ok || !window.supabase) throw new Error('Unavailable');
    const { url, key } = await response.json();
    accountClient = window.supabase.createClient(url, key);
    accountClient.auth.onAuthStateChange((event, session) => {
      if (accountSession?.user.id !== session?.user.id) {
        cartRequestId = undefined;
        cartForm.reset();
        $('cartItems').replaceChildren();
      }
      accountSession = session;
      if (event === 'PASSWORD_RECOVERY') {
        recoveryMode = true;
        show(accountDialog);
      }
      setTimeout(() => { if (accountDialog.open) void renderAccount(); }, 0);
    });
    const { data: auth } = await accountClient.auth.getSession();
    accountSession = auth.session;
  })().catch(error => { accountLoading = undefined; throw error; });
  return accountLoading;
}

async function renderAccount() {
  const signedIn = Boolean(accountSession);
  accountForm.hidden = signedIn && !recoveryMode;
  $('accountProfile').hidden = !signedIn || recoveryMode;
  $('accountEmailRow').hidden = recoveryMode;
  $('accountEmail').required = !recoveryMode;
  $('signIn').hidden = recoveryMode;
  $('signUp').hidden = recoveryMode;
  $('resetPassword').hidden = recoveryMode;
  $('savePassword').hidden = !recoveryMode;
  if (!signedIn || recoveryMode) return;

  const user = accountSession.user;
  $('accountIdentity').textContent = user.email;
  $('accountOrders').replaceChildren();
  try {
    const { data: orders, error } = await accountClient.from('orders')
      .select('id,amount_amd,status,created_at').order('created_at', { ascending: false }).limit(20);
    if (error) throw error;
    if (accountSession?.user.id !== user.id) return;
    for (const order of orders) {
      const row = document.createElement('li');
      const status = { pending:23, confirmed:24, cancelled:25 }[order.status];
      const extraStatus = {hy:{preparing:'Պատրաստվում է',completed:'Ավարտված է'},en:{preparing:'Preparing',completed:'Completed'},ru:{preparing:'Готовится',completed:'Завершён'}};
      const statusLabel = status === undefined ? extraStatus[lang][order.status] || order.status : accountText(status);
      const date = new Intl.DateTimeFormat({hy:'hy-AM',en:'en-GB',ru:'ru-RU'}[lang], {
        dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Yerevan'
      }).format(new Date(order.created_at));
      row.textContent = [order.id.slice(0, 8), date, statusLabel,
        order.amount_amd === null ? '' : order.amount_amd.toLocaleString() + ' AMD'].filter(Boolean).join(' · ');
      $('accountOrders').append(row);
    }
  } catch { message('accountNotice', 10); }
}

$('accountButton').onclick = async () => {
  show(accountDialog);
  message('accountNotice', null);
  try { await initAccount(); await renderAccount(); } catch { message('accountNotice', 10); }
};

accountForm.onsubmit = async event => {
  event.preventDefault();
  const action = event.submitter?.id ?? 'signIn';
  const email = $('accountEmail').value.trim();
  const password = $('accountPassword').value;
  message('accountNotice', null);
  const buttons = [...accountForm.querySelectorAll('button')];
  buttons.forEach(button => { button.disabled = true; });
  try {
    await initAccount();
    const auth = accountClient.auth;
    let result;
    if (action === 'signUp') result = await auth.signUp({
      email, password, options: { emailRedirectTo: callbackURL() }
    });
    else if (action === 'resetPassword') result = await auth.resetPasswordForEmail(email, { redirectTo: callbackURL() });
    else if (action === 'savePassword') result = await auth.updateUser({ password });
    else result = await auth.signInWithPassword({ email, password });
    if (result.error) throw result.error;
    const awaitingEmail = action === 'resetPassword' || (action === 'signUp' && !result.data.session);
    if (action === 'savePassword') recoveryMode = false;
    $('accountPassword').value = '';
    await renderAccount();
    if (awaitingEmail) message('accountNotice', 9);
  } catch { message('accountNotice', 10); }
  finally { buttons.forEach(button => { button.disabled = false; }); }
};

$('signOut').onclick = async () => {
  try {
    const { error } = await accountClient.auth.signOut();
    if (error) throw error;
    $('accountOrders').replaceChildren();
    $('accountIdentity').textContent = '';
    message('accountNotice', null);
    await renderAccount();
  } catch { message('accountNotice', 10); }
};

async function requireCartSession() {
  await initAccount();
  if (accountSession) return true;
  cartDialog.close();
  show(accountDialog);
  await renderAccount();
  message('accountNotice', 22);
  return false;
}

async function loadCart(resetNotice = true) {
  if (resetNotice) message('cartNotice', null);
  cartForm.hidden = true;
  $('cartItems').replaceChildren();
  $('cartTotal').textContent = '';
  const { data: items, error } = await accountClient.from('cart_items')
    .select('gift_id,quantity').order('gift_id');
  if (error) throw error;
  let total = 0;
  cartUnavailable = false;
  for (const item of items) {
    const row = document.createElement('li');
    const gift = catalogItem(item.gift_id);
    const available = availableFor(gift,item.quantity);
    if (!available) cartUnavailable = true;
    if (gift) total += gift[1] * item.quantity;
    const label = document.createElement('label');
    label.textContent = (gift ? name(gift) : '#'+item.gift_id) + ' · ' + accountText(13) + ' ';
    const quantity = document.createElement('input');
    quantity.type = 'number';
    quantity.min = '1';
    quantity.max = String(gift?.[7] == null ? 99 : Math.min(gift[7],99));
    quantity.disabled = !gift || gift[7] === 0;
    quantity.value = item.quantity;
    quantity.onchange = () => {
      const count = quantity.valueAsNumber;
      if (!Number.isInteger(count) || !quantity.checkValidity()) {
        quantity.value = item.quantity;
        return;
      }
      void mutateCart(() => accountClient.from('cart_items')
        .update({ quantity: count }).eq('gift_id', item.gift_id));
    };
    label.append(quantity);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = accountText(12);
    remove.onclick = () => void mutateCart(() => accountClient.from('cart_items')
      .delete().eq('gift_id', item.gift_id));
    row.append(label, remove);
    if (!available) { const warning=document.createElement('span');warning.className='stockUnavailable';warning.textContent=unavailableText();row.append(warning); }
    $('cartItems').append(row);
  }
  if (!items.length && resetNotice) message('cartNotice', 11);
  if (items.length) $('cartTotal').textContent = accountText(21) + ': ' + total.toLocaleString() + ' AMD';
  cartForm.hidden = !items.length;
  $('checkoutCart').disabled = cartUnavailable;
  if (cartUnavailable) $('cartNotice').textContent = unavailableText();
}

async function mutateCart(write) {
  if (cartBusy) return;
  cartBusy = true;
  try {
    if (!await requireCartSession()) return;
    const { error } = await write();
    if (error) throw error;
    cartRequestId = undefined;
    await loadCart();
  } catch { message('cartNotice', 10); }
  finally { cartBusy = false; }
}

$('cartButton').onclick = async () => {
  show(cartDialog);
  try { if (await requireCartSession()) await loadCart(); }
  catch { message('cartNotice', 10); }
};

$('cards').addEventListener('click', event => {
  const button = event.target.closest('[data-add-gift]');
  if (!button || button.disabled || !availableFor(catalogItem(Number(button.dataset.addGift)))) return;
  show(cartDialog);
  void mutateCart(() => accountClient.rpc('add_cart_gift', { p_gift: Number(button.dataset.addGift) }));
});

cartForm.onsubmit = async event => {
  event.preventDefault();
  if (cartBusy || cartUnavailable || !accountSession) return;
  cartBusy = true;
  $('checkoutCart').disabled = true;
  message('cartNotice', null);
  cartRequestId ??= crypto.randomUUID();
  try {
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type':'application/json', Authorization:'Bearer ' + accountSession.access_token },
      body: JSON.stringify({
        id: cartRequestId, name: $('cartName').value, phone: $('cartPhone').value, note: $('cartNote').value
      })
    });
    if (response.status===409 && (await response.json()).error==='out_of_stock') {
      $('cartNotice').textContent=unavailableText(); await refreshCatalog(); await loadCart(false); return;
    }
    if (response.status !== 201) throw new Error('Checkout failed');
    cartRequestId = undefined;
    cartForm.reset();
    message('cartNotice', 18);
    await loadCart(false);
  } catch { message('cartNotice', 10); }
  finally { cartBusy = false; $('checkoutCart').disabled = cartUnavailable; }
};

document.addEventListener('mipah:render', () => {
  updateAccountLabels();
  if (accountDialog.open) void renderAccount();
  if (cartDialog.open && accountSession && !cartBusy) void loadCart().catch(() => message('cartNotice', 10));
});
updateAccountLabels();
if (location.protocol !== 'file:') void initAccount().catch(() => {});
