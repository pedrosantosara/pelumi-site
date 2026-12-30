'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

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
    $('.store-note').textContent = 'O Pelumi ainda não está disponível ' + STORE_NAMES[link.dataset.store] + '.';
  });
});
// On a phone, the general download buttons go straight to the right store.
const device = /android/i.test(navigator.userAgent) ? 'android' : /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : '';
if (STORES[device]) all('[data-download]').forEach(link => { link.href = STORES[device]; });

// The opening follows the scroll: the phone comes to the middle, the three steps pass, and the flower opens petal by petal.
const show = $('.show'), pin = $('.pin'), stage = $('.stage'), steps = all('.steps li'), petals = all('.flower ellipse');
const RISE = 0.6, STEP = 0.85;
const clamp = value => Math.min(1, Math.max(0, value));
let waiting = false, edge = '';
const BLUE = [37, 116, 237], SKY = [151, 201, 255], WHITE = [255, 255, 255], SOFT = [241, 247, 255];
// In 12 steps, so the page does not repaint on every frame.
const mix = (from, to, part) => from.map((value, i) => Math.round(value + (to[i] - value) * Math.round(part * 12) / 12));
const sources = $('#fontes');
// The bars of the browser take the color of the part of the page on screen: blue, sky, then white.
function paintEdge(area, rise) {
  const tall = innerHeight, soft = sources.getBoundingClientRect();
  const page = soft.top < tall / 2 && soft.bottom > tall / 2 ? SOFT : WHITE;
  const color = `rgb(${mix(mix(BLUE, SKY, rise), page, clamp(1 - area.bottom / (tall * 0.6)))})`;
  if (color === edge) return;
  edge = color;
  document.documentElement.style.setProperty('--edge', color);
  $('meta[name=theme-color]').content = color;
}
function follow() {
  waiting = false;
  const area = show.getBoundingClientRect(), passed = -area.top / stage.offsetHeight;
  paintEdge(area, clamp(passed / RISE));
  if (passed > 5) return;
  const at = passed < RISE * 0.55 ? -1 : Math.min(2, Math.max(0, Math.floor((passed - RISE) / STEP)));
  pin.style.setProperty('--rise', clamp(passed / RISE).toFixed(4));
  pin.dataset.step = at;
  steps.forEach((step, i) => step.classList.toggle('on', i === at));
  // The last petal opens together with the last screen.
  const open = clamp((passed - RISE * 0.5) / (RISE * 0.5 + STEP * 2)) * 10;
  petals.forEach((petal, i) => petal.classList.toggle('on', i < Math.floor(open + 0.001)));
}
function ask() {
  if (!waiting) {
    waiting = true;
    requestAnimationFrame(follow);
  }
}
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
follow();

// Morning and night, in the same card.
const period = $('#periodo'), periods = [...period.querySelectorAll('.period button')];
periods.forEach((button, index) => button.addEventListener('click', () => {
  period.classList.toggle('night', index === 1);
  periods.forEach((option, i) => option.setAttribute('aria-pressed', String(i === index)));
}));

// The questions open and close with their height. A tap in the middle of the way turns it around from where it is.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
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
    moving.onfinish = () => {
      item.open = opening;
      item.classList.remove('closing');
      item.style.overflow = '';
      moving = undefined;
    };
  });
});
