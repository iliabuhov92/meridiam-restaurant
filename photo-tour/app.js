const $ = id => document.getElementById(id);
const svg = (name, attributes) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
};
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem('meridiam-photo-' + key)) ?? fallback; }
  catch { return fallback; }
};
const write = (key, value) => {
  try { localStorage.setItem('meridiam-photo-' + key, JSON.stringify(value)); }
  catch { /* The demo remains usable during this session. */ }
};
const currency = new Intl.NumberFormat('ru-RU', {style:'currency',currency:'RUB',maximumFractionDigits:0});
const bookings = read('bookings', []);
const favorites = new Set(read('favorites', []));
const order = new Map();
const form = $('reserve');
const {date, time, guests} = form.elements;
let data, table, selected = false, returnToBooking = false;
let origin;
const demoBusy = '19:00';

function initialize(config) {
  data = config;
  table = data.tables.find(candidate => candidate.id === data.pilot);
  $('outline').setAttribute('points', data.hotspot);
  for (const item of data.tables) {
    const group = svg('g', {transform:`translate(${item.x} ${22-item.y})`,class:'table'});
    const vip = item.zone === 'VIP';
    if (vip || ['М04','М08','М12'].includes(item.id)) {
      group.classList.add('sofa');
      group.append(svg('rect',{x:vip?-1.15:-.78,y:-1.34,width:vip?2.3:1.56,height:.49,rx:.06}));
    }
    const width = vip ? 1.8 : 1.05;
    group.append(svg('rect',{x:-width/2,y:-.43,width,height:.86,rx:.06}));
    const label=svg('text',{x:0,y:0});
    label.textContent=item.id;
    group.append(label);
    if (item.id === data.pilot) {
      group.id='map-pilot';
      group.classList.add('pilot');
      group.setAttribute('role','button');
      group.setAttribute('tabindex','0');
      group.setAttribute('aria-label',`Выбрать стол ${item.id} на плане`);
      activate(group);
    }
    $('tables').append(group);
  }
  $('table-meta').textContent = `${table.zone} · до ${table.seats} гостей · деморежим`;
  const now = new Date();
  date.min = date.value = [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  for (const slot of ['17:00','18:00','19:00','20:00','21:00']) time.add(new Option(slot));
  for (let n=1;n<=6;n++) guests.add(new Option(n));
  guests.value='2';
  $('category').add(new Option('Все блюда',''));
  for (const category of new Set(data.dishes.map(dish => dish.category))) $('category').add(new Option(category));
  activate($('hotspot'));
  $('plan-select').onclick = openBooking;
  $('menu').onclick = () => openMenu(false);
}

function activate(element) {
  element.addEventListener('click', openBooking);
  element.addEventListener('keydown', event => {
    if (!['Enter',' '].includes(event.key)) return;
    event.preventDefault();
    openBooking();
  });
}

function show(view) {
  $('scene').hidden = view === 'plan';
  $('plan').hidden = view !== 'plan';
  $('photo').hidden = $('hero').hidden = view === 'seat';
  $('seat').hidden = $('back').hidden = view !== 'seat';
  $('interior').setAttribute('aria-pressed',view !== 'plan');
  $('layout').setAttribute('aria-pressed',view === 'plan');
}
$('interior').onclick = $('back').onclick = () => show('hall');
$('layout').onclick = $('choose').onclick = () => show('plan');

function slotStatus() {
  if (!date.value || date.value < date.min) return ['Укажите дату визита.',false];
  if (+guests.value > table.seats) return ['Стол не подходит по вместимости.',false];
  if (time.value === demoBusy || bookings.some(booking => booking.date === date.value && booking.time === time.value)) return ['Занят на выбранное время.',false];
  return ['Свободен на выбранное время.',true];
}
function updateStatus() {
  const [message, available] = slotStatus();
  $('availability').textContent = message;
  $('confirm').disabled = !available;
}
function openBooking() {
  origin = document.activeElement;
  selected = true;
  $('hotspot').classList.add('selected');
  $('map-pilot').classList.add('selected');
  form.hidden = false;
  $('receipt').hidden = true;
  updateStatus();
  $('booking').showModal();
}
form.addEventListener('input',updateStatus);
form.addEventListener('submit',event => {
  event.preventDefault();
  if (!slotStatus()[1]) return;
  const items = orderText();
  const booking = {table:table.id,date:date.value,time:time.value,guests:+guests.value,preorder:Object.fromEntries(order)};
  bookings.push(booking);
  write('bookings',bookings);
  form.hidden=true;
  $('receipt').hidden=false;
  $('receipt').textContent = `Тестовая бронь. Стол ${table.id} · ${date.value.split('-').reverse().join('.')} · ${time.value} · гостей ${guests.value}.${items ? ' Предзаказ: ' + items + '.' : ''}`;
  order.clear();
});
$('view-seat').onclick = () => {
  $('booking').close();
  show('seat');
  $('back').focus();
};

function orderText() {
  return data.dishes.filter(dish => order.has(dish.id)).map(dish => `${dish.name} × ${order.get(dish.id)}`).join(', ');
}
function openMenu(fromBooking) {
  returnToBooking = fromBooking || selected;
  $('return-booking').hidden = !returnToBooking;
  renderDishes();
  $('food').showModal();
}
function renderDishes() {
  const category = $('category').value;
  const onlyFavorites = $('favorites').getAttribute('aria-pressed') === 'true';
  $('dishes').replaceChildren();
  for (const dish of data.dishes) {
    if ((category && dish.category !== category) || (onlyFavorites && !favorites.has(dish.id))) continue;
    const card = document.createElement('article');
    const name = document.createElement('h3');
    name.textContent = dish.name;
    const details = document.createElement('p');
    details.textContent = `${dish.description} · ${currency.format(dish.price)}`;
    const favorite = document.createElement('button');
    favorite.textContent = 'В избранное';
    favorite.setAttribute('aria-pressed',favorites.has(dish.id));
    favorite.onclick = () => {
      if (favorites.has(dish.id)) favorites.delete(dish.id);
      else favorites.add(dish.id);
      write('favorites',[...favorites]);
      if (onlyFavorites) { renderDishes(); $('favorites').focus(); }
      else favorite.setAttribute('aria-pressed',favorites.has(dish.id));
    };
    const add = document.createElement('button');
    add.textContent = 'В предзаказ';
    const remove = document.createElement('button');
    remove.textContent='Убрать порцию';
    const count = document.createElement('span');
    function refreshOrder() {
      const quantity = order.get(dish.id) || 0;
      count.textContent = quantity ? ` × ${quantity}` : '';
      remove.disabled = !quantity;
      $('order-summary').textContent = orderText() || 'Предзаказ пока пуст.';
    }
    add.onclick = () => { order.set(dish.id,(order.get(dish.id)||0)+1); refreshOrder(); };
    remove.onclick = () => {
      const quantity = order.get(dish.id);
      if (quantity===1) order.delete(dish.id);
      else order.set(dish.id,quantity-1);
      refreshOrder();
    };
    refreshOrder();
    card.append(name,details,favorite,add,count,remove);
    $('dishes').append(card);
  }
  if (!$('dishes').childElementCount) $('dishes').textContent='В этой категории пока нет блюд.';
  $('order-summary').textContent = orderText() || 'Предзаказ пока пуст.';
}
$('preorder').onclick = () => { $('booking').close(); openMenu(true); };
$('return-booking').onclick = () => { $('food').close(); openBooking(); };
$('category').onchange = renderDishes;
$('favorites').onclick = event => {
  const button = event.currentTarget;
  button.setAttribute('aria-pressed',button.getAttribute('aria-pressed') !== 'true');
  renderDishes();
};
$('fullscreen').onclick = event => {
  event.currentTarget.setAttribute('aria-pressed',$('food').classList.toggle('full'));
};
for (const button of document.querySelectorAll('[data-close]')) button.onclick = () => button.closest('dialog').close();
$('booking').addEventListener('close', () => {
  if (!$('food').open && $('seat').hidden && origin?.isConnected) origin.focus();
});

fetch('./data.json').then(response => {
  if (!response.ok) throw new Error('Ошибка загрузки данных');
  return response.json();
}).then(initialize).catch(error => { $('error').hidden=false; console.error(error); });
