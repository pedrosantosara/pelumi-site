'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const pressed = button => button.getAttribute('aria-pressed') === 'true';
function select(button, value) {
  button.setAttribute('aria-pressed', String(value));
}

const menu = $('.menu');
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  $('#nav').classList.toggle('open', open);
}
menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') === 'false'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    showMenu(false);
    menu.focus();
  }
});

// Paste the public store addresses here. Until then the page says "Em breve" and hides the store badges.
const STORES = { ios: '', android: '' };
if (STORES.ios || STORES.android) {
  all('[data-live]').forEach(element => { element.hidden = false; });
  all('[data-soon]').forEach(element => { element.hidden = true; });
}
const STORE_NAMES = { ios: 'na App Store', android: 'no Google Play' };
all('[data-store]').forEach(link => {
  const url = STORES[link.dataset.store];
  if (url) {
    link.href = url;
    return;
  }
  link.addEventListener('click', event => {
    event.preventDefault();
    link.parentElement.nextElementSibling.textContent =
      'A Pelumi ainda não está disponível ' + STORE_NAMES[link.dataset.store] + '.';
  });
});
// On a phone, the general download buttons go straight to the right store.
const device = /android/i.test(navigator.userAgent) ? 'android' : /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : '';
if (STORES[device]) all('[data-download]').forEach(link => { link.href = STORES[device]; });

const petals = (lit, off) => Array.from({ length: 10 }, (_, i) =>
  `<ellipse cx="20" cy="8.5" rx="4.4" ry="8" transform="rotate(${i * 36} 20 20)" fill="${i < lit ? (i < 5 ? '#2275f3' : '#56aeff') : off}" opacity=".9"/>`).join('');

// Phone preview: the two tabs and the morning steps work like in the app.
const tabs = all('.tabs button');
tabs.forEach(tab => tab.addEventListener('click', () => {
  tabs.forEach(option => select(option, option === tab));
  $('.screen').dataset.tab = tab.dataset.view;
}));
const mockPeriods = [
  { empty: 'Sua manhã', full: 'Manhã concluída', steps: [
    ['Principia', 'Gel de Limpeza GL\u201102', '070341369128', true],
    ['Neutrogena', 'Hydro Boost Water Gel', '7891010882983', true],
    ['Principia', 'PS\u201101 FPS 60', '609963220694', false],
  ] },
  { empty: 'Sua noite', full: 'Noite concluída', steps: [
    ['Principia', 'Gel de Limpeza GL\u201102', '070341369128', false],
    ['Creamy', 'Sérum Niacinamide B', '7908791000007', false],
    ['Neutrogena', 'Hydro Boost Water Gel', '7891010882983', false],
  ] },
];
// The new list comes in from the side of the chosen period, with the same timing as the pill and the app.
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// The questions open and close with their height. A tap in the middle of the way turns it around from where it is.
all('details').forEach(item => {
  const title = item.querySelector('summary');
  let moving;
  title.addEventListener('click', event => {
    if (calm.matches || !item.animate) return;
    event.preventDefault();
    const opening = !item.open || item.classList.contains('closing'), from = item.offsetHeight;
    moving?.cancel();
    item.classList.toggle('closing', !opening);
    item.open = true;
    const to = opening ? item.offsetHeight : title.offsetHeight + item.offsetHeight - item.clientHeight;
    item.style.overflow = 'hidden';
    moving = item.animate({ height: [`${from}px`, `${to}px`] }, { duration: opening ? 380 : 280, easing: 'cubic-bezier(.22,1,.36,1)' });
    if (opening) item.querySelectorAll('p').forEach(text => text.animate(
      { opacity: [0, 1], transform: ['translateY(-8px)', 'none'] }, { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' }));
    moving.onfinish = () => {
      item.open = opening;
      item.classList.remove('closing');
      item.style.overflow = '';
      moving = undefined;
    };
  });
});
function slideIn(element, index) {
  if (calm.matches) return;
  element.animate([
    { opacity: 0, transform: `translateX(${index ? 40 : -40}px)` },
    { opacity: 1, transform: 'none' },
  ], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
}
const mockTabs = all('.split button');
function renderMock(index) {
  const { empty, full, steps } = mockPeriods[index];
  const count = () => {
    const done = steps.filter(step => step[3]).length;
    $('#mock-count').textContent = done === steps.length ? full : done ? done + ' de ' + steps.length + ' feitos' : empty;
  };
  mockTabs.forEach((button, i) => select(button, index === i));
  $('#mock-steps').replaceChildren(...steps.map(step => {
    const [brand, name, code, done] = step;
    const button = document.createElement('button');
    button.innerHTML = `<img src="assets/${code}.jpg" alt=""><span><small>${brand}</small>${name}</span><i></i>`;
    select(button, done);
    button.addEventListener('click', () => {
      step[3] = !step[3];
      select(button, step[3]);
      count();
    });
    return button;
  }));
  count();
}
mockTabs.forEach((button, index) => button.addEventListener('click', () => {
  if (pressed(button)) return;
  renderMock(index);
  slideIn($('#mock-steps'), index);
}));
renderMock(0);

const concerns = all('#concerns button');
const format = new Intl.ListFormat('pt-BR');
concerns.forEach(button => button.addEventListener('click', () => {
  select(button, !pressed(button));
  const topics = concerns.filter(pressed).map(item => item.textContent.toLowerCase());
  $('#summary').textContent = topics.length
    ? 'Você quer acompanhar ' + format.format(topics) + '.'
    : 'Selecione uma ou mais opções para começar.';
}));

const products = all('.products article');
const filters = all('#filters button');
filters.forEach(button => button.addEventListener('click', () => {
  select(button, !pressed(button));
  const tags = filters.filter(pressed).map(option => option.dataset.filter);
  products.forEach(product => {
    product.hidden = !tags.every(tag => product.dataset.tags.split(' ').includes(tag));
  });
  const count = products.filter(product => !product.hidden).length;
  $('#matches').textContent = !tags.length ? '' : count === 0
    ? 'Nenhum exemplo reúne essas preferências. Desmarque um filtro para ver mais.'
    : count === 1 ? '1 produto encontrado' : count + ' produtos encontrados';
}));

// Each period keeps its own checklist until the tab closes.
const routines = [
  { title: 'Bom dia!', tasks: [
    ['Limpeza', 'Gel de Limpeza GL-02', '070341369128', true],
    ['Hidratação', 'Hydro Boost Water Gel', '7891010882983', true],
    ['Proteção solar', 'PS-01 FPS 60', '609963220694', false],
  ] },
  { title: 'Boa noite!', tasks: [
    ['Limpeza', 'Gel de Limpeza GL-02', '070341369128', false],
    ['Sérum', 'Niacinamide B', '7908791000007', false],
    ['Hidratação', 'Hydro Boost Water Gel', '7891010882983', false],
  ] },
];
const periods = all('.period button');
function renderPeriod(index) {
  const { title, tasks } = routines[index];
  function updateProgress() {
    const done = tasks.filter(task => task[3]).length;
    $('#progress').textContent = done === tasks.length ? 'Concluída!' : done + ' de ' + tasks.length;
    $('progress').max = tasks.length;
    $('progress').value = done;
  }
  $('#rotina').classList.toggle('night', index === 1);
  periods.forEach((button, i) => select(button, index === i));
  $('#period-title').textContent = title;
  $('#steps').replaceChildren(...tasks.map(task => {
    const [name, label, code, done] = task;
    const button = document.createElement('button');
    button.innerHTML = `<img loading="lazy" src="assets/${code}.jpg" alt=""><span>${name}<small>${label}</small></span>`;
    select(button, done);
    button.addEventListener('click', () => {
      task[3] = !task[3];
      select(button, task[3]);
      updateProgress();
    });
    return button;
  }));
  updateProgress();
}
periods.forEach((button, index) => button.addEventListener('click', () => {
  if (pressed(button)) return;
  renderPeriod(index);
  slideIn($('#steps'), index);
}));
renderPeriod(0);

const journal = [
  'Registre sua primeira foto e escolha o que quer acompanhar.',
  'Observe quais passos cabem melhor no seu dia.',
  'Compare uma foto nova com a primeira, usando a mesma luz.',
  'Reveja os produtos que você conseguiu usar com frequência.',
  'Anote o que mudou e o que você quer manter.',
  'Compare seus registros e escolha o próximo objetivo.',
];
const flowers = [2, 4, 5, 7, 9, 10].map((count, index) => {
  const button = document.createElement('button');
  button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 40 40">${petals(count, '#d5e4f8')}</svg>Semana ${index + 1}`;
  button.addEventListener('click', () => {
    flowers.forEach(option => select(option, option === button));
    $('.week-copy').textContent = journal[index];
  });
  $('.weeks').append(button);
  return button;
});
flowers[0].click();
