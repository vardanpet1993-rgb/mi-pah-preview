'use strict';
const $=id=>document.getElementById(id);
const T={hy:['Մի պահ','Պահեր, որոնք չեն փաթեթավորվում։','Գտիր յուրահատուկ նվերներ և կազմակերպիր անակնկալներ սիրելի մարդկանց համար։','Բացահայտիր գաղափարները','Կատալոգ','Որոնել','Բոլոր առիթները','Բոլոր ստացողները','Ցանկացած բյուջե','Մաքրել','Ընտրյալներ','Մանրամասն','Հայտ ուղարկել','Անհատական միջոցառումներ','Պատմիր քո գաղափարի մասին, և նախագծենք յուրահատուկ անակնկալ։','Անուն','Հեռախոս','Մեկնաբանություն','Պահպանել փորձնական հայտը','Փորձնական հայտը պահվեց այս բրաուզերում։ Չի ուղարկվել։','Արդյունք չկա','Ծնունդ','Սեր','Այլ առիթ','Ընկեր','Զուգընկեր','Ընտանիք','','Փորձնական կայք'],en:['Unbox Joy',"Moments you can't wrap.",'Discover unique gifts and plan surprises for the people you love.','Explore ideas','Catalog','Search','All occasions','All recipients','Any budget','Reset','Favorites','Details','Request','Personal events','Tell us your idea and plan a special surprise.','Name','Phone','Notes','Save demo request','Demo request saved in this browser. Nothing was sent.','No results','Birthday','Love','Other','Friend','Partner','Family','','Demo website'],ru:['Миг счастья','Счастье не упакуешь.','Найдите необычные подарки и организуйте сюрпризы для близких.','Найти идеи','Каталог','Поиск','Все поводы','Все получатели','Любой бюджет','Сбросить','Избранное','Подробнее','Оставить заявку','Индивидуальные мероприятия','Расскажите о своей идее и спланируйте особенный сюрприз.','Имя','Телефон','Комментарий','Сохранить тестовую заявку','Тестовая заявка сохранена в браузере. Ничего не отправлено.','Нет результатов','День рождения','Любовь','Другой повод','Друг','Партнёр','Семья','','Тестовый сайт']};
const data=[["☕", 4500, 0, 0, ["Ամանորյա բաժակ", "Christmas mug", "Новогодняя кружка"]], ["🧦", 3500, 0, 1, ["Տոնական գուլպաներ", "Festive socks", "Праздничные носки"]], ["🕯️", 5500, 0, 2, ["Դարչինի բույրով մոմ", "Cinnamon candle", "Свеча с корицей"]], ["🍫", 6500, 0, 0, ["Շոկոլադի հավաքածու", "Chocolate set", "Набор шоколада"]], ["🎄", 4000, 0, 1, ["Տոնածառի խաղալիքներ", "Tree ornaments", "Ёлочные игрушки"]], ["📓", 5000, 0, 2, ["Նոթատետր", "Notebook", "Блокнот"]], ["🧤", 7000, 0, 0, ["Տաք ձեռնոցներ", "Warm gloves", "Тёплые перчатки"]], ["🧩", 8000, 0, 1, ["Փազլ", "Puzzle", "Пазл"]], ["🍵", 9000, 0, 2, ["Թեյի հավաքածու", "Tea set", "Чайный набор"]], ["🎁", 12000, 0, 0, ["Գաղտնի նվեր-տուփ", "Mystery gift box", "Секретная подарочная коробка"]], ["🎂", 12000, 1, 1, ["Ծննդյան տորթ", "Birthday cake", "Торт на день рождения"]], ["🎈", 18000, 1, 2, ["Փուչիկների ձևավորում", "Balloon decoration", "Оформление шарами"]], ["📷", 30000, 1, 0, ["Ֆոտոսեսիա", "Photo session", "Фотосессия"]], ["🎧", 25000, 1, 1, ["Ականջակալներ", "Headphones", "Наушники"]], ["📚", 8000, 1, 2, ["Գրքերի հավաքածու", "Book set", "Набор книг"]], ["🎨", 15000, 1, 0, ["Նկարչության դաս", "Painting class", "Урок живописи"]], ["🪴", 9000, 1, 1, ["Սենյակային բույս", "Houseplant", "Комнатное растение"]], ["🧁", 7000, 1, 2, ["Քաղցրավենիքի տուփ", "Dessert box", "Коробка десертов"]], ["🎟️", 20000, 1, 0, ["Համերգի տոմսեր", "Concert tickets", "Билеты на концерт"]], ["🎁", 16000, 1, 1, ["Անհատական նվեր-տուփ", "Personal gift box", "Именная коробка"]], ["🥂", 22000, 2, 2, ["Բյուրեղյա բաժակներ", "Crystal glasses", "Хрустальные бокалы"]], ["🖼️", 18000, 2, 0, ["Անհատական դիմանկար", "Custom portrait", "Портрет на заказ"]], ["🏺", 15000, 2, 1, ["Կերամիկական սպասք", "Ceramic tableware", "Керамическая посуда"]], ["🛏️", 35000, 2, 2, ["Անկողնային հավաքածու", "Bedding set", "Комплект белья"]], ["📔", 12000, 2, 0, ["Հարսանեկան ալբոմ", "Wedding album", "Свадебный альбом"]], ["🍽️", 40000, 2, 1, ["Ընթրիք երկուսի համար", "Dinner for two", "Ужин на двоих"]], ["🧳", 65000, 2, 2, ["Հանգստյան ուղևորություն", "Weekend getaway", "Поездка на выходные"]], ["💐", 25000, 2, 0, ["Հարսանեկան ծաղկեփունջ", "Wedding bouquet", "Свадебный букет"]], ["🕰️", 19000, 2, 1, ["Անվանական ժամացույց", "Personalized clock", "Именные часы"]], ["🏠", 28000, 2, 2, ["Տան դեկորի հավաքածու", "Home decor set", "Набор декора"]], ["🌹", 15000, 3, 0, ["Վարդերի փունջ", "Rose bouquet", "Букет роз"]], ["💌", 5000, 3, 1, ["Սիրո նամակների տուփ", "Love letter box", "Коробка любовных писем"]], ["🕯️", 25000, 3, 2, ["Ռոմանտիկ երեկո", "Romantic evening", "Романтический вечер"]], ["💍", 35000, 3, 0, ["Զարդ", "Jewelry", "Украшение"]], ["🧸", 9000, 3, 1, ["Փափուկ արջուկ", "Teddy bear", "Плюшевый мишка"]], ["🍓", 11000, 3, 2, ["Շոկոլադապատ ելակ", "Chocolate strawberries", "Клубника в шоколаде"]], ["📸", 28000, 3, 0, ["Զույգի ֆոտոսեսիա", "Couple photo shoot", "Парная фотосессия"]], ["🎶", 18000, 3, 1, ["Անհատական երգ", "Personal song", "Персональная песня"]], ["🧺", 22000, 3, 2, ["Ռոմանտիկ պիկնիկ", "Romantic picnic", "Романтический пикник"]], ["🧣", 14000, 3, 0, ["Նուրբ շարֆ", "Elegant scarf", "Элегантный шарф"]], ["🍯", 7500, 4, 1, ["Մեղրի հավաքածու", "Honey set", "Набор мёда"]], ["💐", 12000, 4, 2, ["Շնորհակալության ծաղիկներ", "Thank-you flowers", "Цветы в знак благодарности"]], ["🍪", 6500, 4, 0, ["Թխվածքաբլիթների տուփ", "Cookie box", "Коробка печенья"]], ["☕", 11000, 4, 1, ["Սուրճի հավաքածու", "Coffee set", "Кофейный набор"]], ["🪴", 8000, 4, 2, ["Փոքրիկ բույս", "Mini plant", "Мини-растение"]], ["🖊️", 9000, 4, 0, ["Անվանական գրիչ", "Personalized pen", "Именная ручка"]], ["🧴", 16000, 4, 1, ["Խնամքի հավաքածու", "Care set", "Набор ухода"]], ["🖼️", 10000, 4, 2, ["Հուշանվեր", "Keepsake", "Памятный сувенир"]], ["🫖", 13000, 4, 0, ["Թեյնիկ և թեյ", "Teapot and tea", "Чайник и чай"]], ["🎁", 20000, 4, 1, ["Շնորհակալության զամբյուղ", "Thank-you basket", "Корзина благодарности"]], ["💼", 28000, 5, 2, ["Գործնական պայուսակ", "Business bag", "Деловая сумка"]], ["📓", 12000, 5, 0, ["Պլանավորիչ", "Planner", "Ежедневник"]], ["🖊️", 18000, 5, 1, ["Պրեմիում գրիչ", "Premium pen", "Премиальная ручка"]], ["🔋", 16000, 5, 2, ["Դյուրակիր լիցքավորիչ", "Power bank", "Пауэрбанк"]], ["☕", 19000, 5, 0, ["Սուրճի գործնական հավաքածու", "Office coffee set", "Офисный кофейный набор"]], ["🗂️", 14000, 5, 1, ["Փաստաթղթերի թղթապանակ", "Document folder", "Папка для документов"]], ["🧳", 22000, 5, 2, ["Ճամփորդական հավաքածու", "Travel kit", "Дорожный набор"]], ["🕰️", 25000, 5, 0, ["Սեղանի ժամացույց", "Desk clock", "Настольные часы"]], ["🎁", 30000, 5, 1, ["Կորպորատիվ նվեր-տուփ", "Corporate gift box", "Корпоративная коробка"]], ["🏺", 17000, 5, 2, ["Հայկական հուշանվեր", "Armenian souvenir", "Армянский сувенир"]], ["🧺", 15000, 6, 0, ["Պիկնիկի զամբյուղ", "Picnic basket", "Корзина для пикника"]], ["🎮", 20000, 6, 1, ["Սեղանի խաղ", "Board game", "Настольная игра"]], ["🧁", 8000, 6, 2, ["Անակնկալ աղանդեր", "Surprise dessert", "Десерт-сюрприз"]], ["🎨", 14000, 6, 0, ["Կավագործության դաս", "Pottery class", "Урок гончарства"]], ["📷", 30000, 6, 1, ["Ընտանեկան ֆոտոսեսիա", "Family photo session", "Семейная фотосессия"]], ["🌿", 18000, 6, 2, ["Հանգստի հավաքածու", "Relaxation set", "Набор для отдыха"]], ["🎟️", 12000, 6, 0, ["Թատրոնի տոմսեր", "Theatre tickets", "Билеты в театр"]], ["🍇", 11000, 6, 1, ["Հայկական համերի տուփ", "Armenian treats box", "Коробка армянских угощений"]], ["🧩", 9000, 6, 2, ["Ընտանեկան փազլ", "Family puzzle", "Семейный пазл"]], ["🎁", 25000, 6, 0, ["Անակնկալ ըստ ցանկության", "Custom surprise", "Сюрприз на заказ"]]];
const occasions={hy:['Գաղտնի Սանտա','Ծնունդ','Հարսանիք','Սեր','Շնորհակալություն','Գործնական','Այլ առիթներ'],en:['Secret Santa','Birthday','Wedding','Love','Gratitude','Business','Other occasions'],ru:['Тайный Санта','День рождения','Свадьба','Любовь','Благодарность','Деловые','Другие поводы']};
const extra={hy:['Զարմացրու նրանց, ովքեր թանկ են քեզ համար','Նվերներ ըստ առիթների','Դիտել կատալոգը','Նվերների հավաքածուներ, անակնկալներ և անհատական լուծումներ','Ցուցադրական առաջարկ'],en:['Surprise the people you love','Choose a gift by occasion','Browse catalog','Gift sets, surprises and personal experiences','Demo offer'],ru:['Удивите тех, кто вам дорог','Выберите подарок по поводу','Смотреть каталог','Подарочные наборы, сюрпризы и индивидуальные решения','Тестовое предложение']};
let lang='hy',only=false,selected=null;const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};let fav=read('mipah-v2-favorites',[]);const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};const tr=i=>T[lang][i];const name=d=>d[4][['hy','en','ru'].indexOf(lang)];const price=d=>d[1].toLocaleString()+' AMD';
function options(id,labels){$(id).replaceChildren(...labels.map((s,i)=>new Option(s,i-1)))}
const occasionIconPaths = [
  'M4 10h16v4H4z M6 14v7h12v-7 M12 10v11 M12 10H8.5A2.5 2.5 0 1 1 11 7.5L12 10Z M12 10h3.5A2.5 2.5 0 1 0 13 7.5L12 10Z',
  'M4 15h16v6H4z M7 15v-4h10v4 M4 18c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 M12 11V8 M12 6v-.5',
  'M12 9a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z M8 4h8l2 2-3 3H9L6 6z',
  'M20.8 8.8c0 4.3-8.8 10.2-8.8 10.2S3.2 13.1 3.2 8.8A4.5 4.5 0 0 1 12 7.5a4.5 4.5 0 0 1 8.8 1.3Z',
  'M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z',
  'M4 8h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2 M3 13h18 M10 13v2h4v-2',
  'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z'
];

function occasionIcon(index) {
  const namespace = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(namespace, 'svg');
  icon.setAttribute('class', 'occasion-icon');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('focusable', 'false');
  const shape = document.createElementNS(namespace, 'path');
  shape.setAttribute('d', occasionIconPaths[index]);
  shape.setAttribute('fill', 'none');
  shape.setAttribute('stroke', 'currentColor');
  shape.setAttribute('stroke-width', '1.7');
  shape.setAttribute('stroke-linecap', 'round');
  shape.setAttribute('stroke-linejoin', 'round');
  icon.append(shape);
  return icon;
}

function selectOccasion(index) {
  only = false;
  $('search').value = '';
  $('recipient').value = -1;
  $('budget').value = -1;
  $('occasion').value = index;
  cards();
  $('catalog').scrollIntoView();
}

function updateStickyOccasions() {
  const bar = $('stickyOccasions');
  const catalog = $('catalog');
  const offset = parseFloat(getComputedStyle(catalog).scrollMarginTop) || 0;
  // Keep the navigation visible at the scrollIntoView destination.
  bar.hidden = catalog.getBoundingClientRect().top > offset + 2;
}

function renderStickyOccasions() {
  const bar = $('stickyOccasions');
  bar.setAttribute('aria-label', extra[lang][1]);
  bar.replaceChildren(...occasions[lang].slice(1).map((label, offset) => {
    const index = offset + 1;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.occasion = index;
    button.append(occasionIcon(index), label);
    button.onclick = () => selectOccasion(index);
    return button;
  }));
  updateStickyOccasions();
}

function render(){document.documentElement.lang=lang;const blog=$('blogLink');blog.textContent={hy:'Բլոգ',en:'Blog',ru:'Блог'}[lang];blog.href=lang==='hy'?'/mi-pah-preview/blog/':'/mi-pah-preview/blog/'+lang+'/';document.title=tr(0);['brand','slogan','intro','explore','heading','reset','favorites','eventTitle','eventText','eventButton','nameLabel','phoneLabel','noteLabel','submit','footer'].forEach((id,i)=>$(id).textContent=tr([0,1,2,3,4,9,10,13,14,12,15,16,17,18,28][i]));$('tagline').textContent=tr(1);$('slogan').textContent=extra[lang][0];$('occasionTitle').textContent=extra[lang][1];$('explore').textContent=extra[lang][2];$('intro').textContent=extra[lang][3];$('occasionTiles').replaceChildren(...occasions[lang].slice(1).map((label,offset)=>{const index=offset+1;const tile=document.createElement('button');tile.type='button';tile.className='tile';tile.dataset.occasion=index;tile.append(occasionIcon(index),label);tile.onclick=()=>selectOccasion(index);return tile}));$('search').placeholder=tr(5);options('occasion',[tr(6),...occasions[lang]]);options('recipient',[tr(7),tr(24),tr(25),tr(26)]);options('budget',[tr(8),'≤ 15,000 AMD','≤ 30,000 AMD','> 30,000 AMD']);renderStickyOccasions();cards()}
// Pexels photo IDs approved for each catalog gift.
const giftPhotos = {
  0: 29892937, 1: 6139357, 2: 12349435, 3: 13278153, 4: 29614884, 5: 5554650, 6: 6265432, 7: 1586951, 8: 6998019, 9: 7358301,
  10: 5804902, 11: 36231146, 12: 18022349, 13: 20385203, 14: 7034646, 15: 8382636, 16: 1084188, 17: 17043404, 18: 29755921, 19: 5872349,
  20: 37120043, 21: 39619149, 22: 7674568, 23: 4989081, 24: 15548877, 25: 6670571, 26: 6213949, 27: 5037600, 28: 11066021, 29: 38844211,
  30: 12385171, 31: 7679776, 32: 40347567, 33: 10330851, 34: 6771361, 35: 15062603, 36: 20413736, 37: 3944103, 38: 8528754, 39: 37177453,
  40: 1872900, 41: 4439414, 42: 9544787, 43: 7502805, 44: 11389796, 45: 4668363, 46: 8842630, 47: 326616, 48: 30407397, 49: 6952490,
  50: 7869710, 51: 6690827, 52: 13583360, 53: 37475677, 54: 7657975, 55: 4792285, 56: 31974872, 57: 10665320, 58: 10757836, 59: 8349009,
  60: 10669595, 61: 8111262, 62: 6619896, 63: 34059834, 64: 39922715, 65: 8468662, 66: 12279444, 67: 1718197, 68: 6692844, 69: 27200476
};

function giftMarkup(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function giftArt(gift, index) {
  const giftId = gift[5] ?? index;
  const storedImage = gift[6];
  const originalTestImage = 'https://deploy-preview-12--mi-pah.netlify.app/assets/festive-socks.jpg';
  if (storedImage?.startsWith('https://') && !(giftId === 70 && storedImage === originalTestImage)) {
    return '<div class="art"><img src="' + giftMarkup(storedImage) + '" alt="' + giftMarkup(name(gift)) + '" loading="lazy" decoding="async"></div>';
  }
  if (Number.isInteger(giftId) && giftId >= 0 && giftId < 71) {
    const filename = String(giftId + 1).padStart(2, '0') + '.jpg';
    return '<div class="art"><img src="/mi-pah-preview/assets/gifts/' + filename + '" alt="' + giftMarkup(name(gift)) + '" width="960" height="540" loading="lazy" decoding="async"></div>';
  }
  const photoId = giftPhotos[giftId];
  const image = photoId
    ? '<img src="https://images.pexels.com/photos/' + photoId + '/pexels-photo-' + photoId + '.jpeg?auto=compress&amp;cs=tinysrgb&amp;w=600" alt="" loading="lazy" decoding="async">' 
    : giftMarkup(gift[0]);
  return '<div class="art">' + image + '</div>';
}

const unavailableText = () => ({hy:'Առկա չէ',en:'Out of stock',ru:'Нет в наличии'})[lang];
const availableFor = (gift, quantity = 1) => Boolean(gift) && (gift[7] == null || gift[7] >= quantity);
const catalogIndex = id => data.findIndex((gift,index) => (gift[5] ?? index) === id);

function cards(){
  const selectedOccasion = $('occasion').value;
  for (const button of $('stickyOccasions').children) {
    button.setAttribute('aria-pressed', String(button.dataset.occasion === selectedOccasion));
  }
  const root=$('cards');root.replaceChildren();
  data.forEach((gift,index)=>{
    const id=gift[5]??index, o=+$('occasion').value, r=+$('recipient').value, b=+$('budget').value;
    if((only&&!fav.includes(id))||(o>=0&&gift[2]!==o)||(r>=0&&gift[3]!==r)||(b===0&&gift[1]>15000)||(b===1&&gift[1]>30000)||(b===2&&gift[1]<=30000)||!name(gift).toLowerCase().includes($('search').value.toLowerCase())) return;
    const card=document.createElement('article');card.className='card';
    const stock=availableFor(gift);
    card.innerHTML=giftArt(gift,index)+'<div class="cardbody"><h3>'+giftMarkup(name(gift))+'</h3><p>'+price(gift)+'</p>'+(!stock?'<p class="stockUnavailable">'+unavailableText()+'</p>':'')+'<div class="actions"><button class="primary">'+tr(11)+'</button><button aria-label="Favorite">'+(fav.includes(id)?'♥':'♡')+'</button></div></div>';
    const buttons=card.querySelectorAll('button');buttons[0].onclick=()=>detail(id);buttons[1].onclick=()=>{fav=fav.includes(id)?fav.filter(x=>x!==id):[...fav,id];save('mipah-v2-favorites',fav);cards()};
    const add=document.createElement('button');add.type='button';add.dataset.addGift=id;add.disabled=!stock;card.querySelector('.actions').append(add);root.append(card);
  });
  if(!root.children.length)root.textContent=tr(20);$('favorites').textContent=tr(10)+(only?' ♥':'')+' ('+fav.length+')';document.dispatchEvent(new Event('mipah:render'));
}
function detail(id){
  const index=catalogIndex(id), gift=data[index];if(!gift)return;
  const available=availableFor(gift);
  $('detailBody').innerHTML=giftArt(gift,index)+'<h2>'+giftMarkup(name(gift))+'</h2><p>'+price(gift)+'</p><p>'+occasions[lang][gift[2]]+' · '+tr(24+gift[3])+'</p>'+(!available?'<p class="stockUnavailable">'+unavailableText()+'</p>':'')+'<button class="primary" '+(available?'':'disabled')+'>'+ (available?tr(12):unavailableText())+'</button>';
  $('detailBody').querySelector('button').onclick=()=>{$('detail').close();order(id)};$('detail').showModal();
}
function order(id){
  const gift=id===null?null:data[catalogIndex(id)];if(id!==null&&!availableFor(gift))return;
  selected=id;$('orderTitle').textContent=tr(12);$('orderItem').textContent=id===null?tr(13):name(gift)+' · '+price(gift);$('notice').textContent='';$('order').showModal();
}
const orderMessages = {
  hy: ['Չհաջողվեց գրանցել հայտը։ Փորձիր նորից։', 'Հայտը գրանցվեց։'],
  en: ['Could not register your request. Please try again.', 'Your request was registered.'],
  ru: ['Не удалось зарегистрировать заявку. Попробуйте снова.', 'Заявка зарегистрирована.']
};
let pendingOrder;
$('orderForm').onsubmit = async event => {
  event.preventDefault();
  const button = $('submit');
  const notice = $('notice');
  if (button.disabled) return;
  if (location.protocol === 'file:') {
    notice.textContent = orderMessages[lang][0];
    return;
  }

  const fields = {
    giftId: selected,
    name: $('customer').value.trim(),
    phone: $('phone').value.trim(),
    note: $('note').value.trim()
  };
  const signature = JSON.stringify(fields);
  if (pendingOrder?.signature !== signature) pendingOrder = { signature, id: crypto.randomUUID() };
  button.disabled = true;
  notice.textContent = '';
  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, id: pendingOrder.id })
    });
    if (response.status === 409 && (await response.json()).error === 'out_of_stock') {
      notice.textContent = unavailableText(); void refreshCatalog(); return;
    }
    if (response.status !== 201) throw new Error('Failed to submit order');
    event.target.reset();
    pendingOrder = undefined;
    notice.textContent = orderMessages[lang][1];
  } catch {
    notice.textContent = orderMessages[lang][0];
  } finally {
    button.disabled = false;
  }
};
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());$('eventButton').onclick=()=>order(null);$('language').onchange=e=>{lang=e.target.value;render()};$('favorites').onclick=()=>{only=!only;cards();$('catalog').scrollIntoView()};['search','occasion','recipient','budget'].forEach(id=>$(id).oninput=cards);$('reset').onclick=()=>{only=false;$('search').value='';render()};render();

let catalogRequest;
function refreshCatalog(){
  if(location.protocol==='file:')return Promise.resolve();
  if(catalogRequest)return catalogRequest;
  catalogRequest=fetch('/api/orders',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(rows=>{
    if(!Array.isArray(rows))return;
    data.splice(0,data.length,...rows.map(row=>[row.icon,row.price_amd,row.category_id,row.recipient,row.names,row.id,row.image_url,row.stock_quantity]));
    cards();
  }).catch(()=>{}).finally(()=>{catalogRequest=undefined;});
  return catalogRequest;
}
void refreshCatalog();
window.addEventListener('focus',refreshCatalog);
window.addEventListener('storage',()=>void refreshCatalog());

window.addEventListener('scroll', updateStickyOccasions, { passive:true });
window.addEventListener('resize', updateStickyOccasions);
if ('ResizeObserver' in window) new ResizeObserver(updateStickyOccasions).observe($('occasionTiles'));
