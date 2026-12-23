(() => {
  const strings = {
    hy: ['Կազմել նվերների փաթեթ','Որոնել նվեր','Ընտրիր 2–12 նվեր՝ յուրաքանչյուրից մեկ հատ','Պատվիրողի անունը','Պատվիրողի հեռախոսը','Ստացող','Անուն','Հեռախոս','Առաքման հասցե','Ավելացնել ստացող','Հեռացնել','Ուղարկել հայտը','Մեկ փաթեթ','Բոլոր փաթեթները','Հայտն ընդունվել է։','Չհաջողվեց ուղարկել հայտը։ Ստուգիր դաշտերը կամ փորձիր նորից։','Ընտրիր 2–12 նվեր։'],
    en: ['Build a gift bundle','Search gifts','Choose 2–12 gifts, one of each','Your name','Your phone','Recipient','Name','Phone','Delivery address','Add recipient','Remove','Submit request','One bundle','All bundles','Your request was received.','Could not submit. Check your entries or try again.','Choose 2–12 gifts.'],
    ru: ['Собрать набор подарков','Поиск подарков','Выберите 2–12 подарков, по одному каждого вида','Ваше имя','Ваш телефон','Получатель','Имя','Телефон','Адрес доставки','Добавить получателя','Удалить','Отправить заявку','Один набор','Все наборы','Заявка принята.','Не удалось отправить заявку. Проверьте поля или повторите попытку.','Выберите 2–12 подарков.']
  };
  const labels = ['openGiftBundle','bundleSearchLabel','bundleGiftsLegend','bundleNameLabel','bundlePhoneLabel'];
  const dialog = $('giftBundle');
  const form = $('bundleForm');
  const recipients = $('bundleRecipients');
  const choices = $('bundleChoices');
  const selected = new Set();
  let pending;
  let busy = false;
  let submitted = false;
  const tx = i => strings[lang][i];
  const money = value => value.toLocaleString() + ' AMD';

  function refreshTotal() {
    const cost = data.reduce((sum, gift, i) => sum + (selected.has(gift[5] ?? i) ? gift[1] : 0), 0);
    $('bundleTotal').textContent = tx(12) + ' · ' + money(cost) + ' / ' + tx(13) + ' · ' + money(cost * recipients.children.length);
  }

  function filterChoices() {
    const query = $('bundleSearch').value.trim().toLocaleLowerCase();
    for (const label of choices.children) {
      label.hidden = !label.textContent.toLocaleLowerCase().includes(query);
    }
  }

  function refreshRecipients() {
    for (const [i, row] of Array.from(recipients.children).entries()) {
      row.querySelector('legend').textContent = tx(5) + ' ' + (i + 1);
      row.querySelectorAll('label span').forEach((label, j) => { label.textContent = tx(6 + j) + ' '; });
      row.querySelector('button').textContent = tx(10);
      row.querySelector('button').hidden = recipients.children.length <= 2;
    }
    $('addBundleRecipient').disabled = busy || recipients.children.length >= 10;
    refreshTotal();
  }

  function addRecipient() {
    const row = document.createElement('fieldset');
    row.append(document.createElement('legend'));
    for (const [field, length] of [['name',100],['phone',20],['address',200]]) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.name = field;
      input.type = field === 'phone' ? 'tel' : 'text';
      input.required = true;
      input.maxLength = length;
      label.append(document.createElement('span'), input);
      row.append(label);
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.onclick = () => {
      if (busy || recipients.children.length <= 2) return;
      row.remove();
      refreshRecipients();
    };
    row.append(remove);
    recipients.append(row);
    refreshRecipients();
  }

  function render() {
    labels.forEach((id, index) => { $(id).textContent = tx(index); });
    $('bundleTitle').textContent = tx(0);
    $('submitGiftBundle').textContent = tx(11);
    $('addBundleRecipient').textContent = tx(9);
    if (!dialog.open) return;
    choices.replaceChildren(...data.map((gift, index) => {
      const id = gift[5] ?? index;
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = selected.has(id);
      input.disabled = !availableFor(gift);
      input.onchange = () => {
        if (input.checked && selected.size >= 12) {
          input.checked = false;
          $('bundleNotice').textContent = tx(16);
          return;
        }
        if (input.checked) selected.add(id);
        else selected.delete(id);
        $('bundleNotice').textContent = '';
        refreshTotal();
      };
      label.append(input, name(gift)+(input.disabled?' · '+unavailableText():''));
      return label;
    }));
    filterChoices();
    refreshRecipients();
  }

  $('openGiftBundle').onclick = () => {
    if (submitted) {
      form.reset();
      selected.clear();
      recipients.replaceChildren();
      pending = undefined;
      submitted = false;
      $('submitGiftBundle').disabled = false;
    }
    $('bundleNotice').textContent = '';
    if (!recipients.children.length) {
      addRecipient();
      addRecipient();
    }
    dialog.showModal();
    render();
  };
  $('closeGiftBundle').onclick = () => dialog.close();
  $('bundleSearch').oninput = filterChoices;
  $('addBundleRecipient').onclick = addRecipient;
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy || submitted) return;
    if (selected.size < 2) {
      $('bundleNotice').textContent = tx(16);
      return;
    }
    if ([...selected].some(id=>!availableFor(data[catalogIndex(id)],recipients.children.length))) {
      $('bundleNotice').textContent=unavailableText();return;
    }
    const bundle = {
      giftIds: [...selected].sort((a, b) => a - b),
      recipients: Array.from(recipients.children, row => Object.fromEntries(
        Array.from(row.querySelectorAll('input'), input => [input.name, input.value.trim()])
      ))
    };
    const request = {giftId:null,name:$('bundleName').value.trim(),phone:$('bundlePhone').value.trim(),bundle};
    const signature = JSON.stringify(request);
    if (pending?.signature !== signature) pending = {signature,id:crypto.randomUUID()};
    busy = true;
    $('submitGiftBundle').disabled = true;
    $('bundleNotice').textContent = '';
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({...request, id: pending.id})
      });
      if (response.status===409 && (await response.json()).error==='out_of_stock') {
        $('bundleNotice').textContent=unavailableText();void refreshCatalog();return;
      }
      if (response.status !== 201) throw new Error('Order request failed');
      $('bundleNotice').textContent = tx(14);
      submitted = true;
    } catch {
      $('bundleNotice').textContent = tx(15);
    } finally {
      busy = false;
      $('submitGiftBundle').disabled = submitted;
    }
  };
  dialog.addEventListener('close', () => { if (!busy) $('submitGiftBundle').disabled = false; });
  document.addEventListener('mipah:render', render);
  render();
})();
