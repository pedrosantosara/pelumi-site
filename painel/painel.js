// The panel. This file is public, so it holds no key and no data: everything comes from the function 'painel', after the login and the code.
// What people wrote only goes in as text (textContent), never as HTML.
(() => {
  const root = document.getElementById('app');
  // Nobody may show this page inside of another one.
  if (window.top !== window.self) return;

  function el(tag, attrs, ...children) {
    const node = tag === 'svg' || tag.startsWith('svg:') ? document.createElementNS('http://www.w3.org/2000/svg', tag.replace('svg:', '')) : document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    node.append(...children.flat().filter((c) => c != null && c !== false));
    return node;
  }
  const show = (...nodes) => root.replaceChildren(...nodes);
  const number = (n) => Number(n).toLocaleString('pt-BR');
  const money = (n, currency) => Number(n).toLocaleString('pt-BR', { style: 'currency', currency });
  const day = (iso, options = { day: 'numeric', month: 'short' }) => new Date(iso + 'T12:00:00Z').toLocaleDateString('pt-BR', { timeZone: 'UTC', ...options });
  const moment = (iso) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const monthName = (iso, options = { month: 'long', year: 'numeric' }) => day(iso + '-15', options);
  const monthsFrom = (iso, n) => { const d = new Date(iso + '-15T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
  const plural = (n, one, many) => number(n) + ' ' + (n === 1 ? one : many);
  const brand = () => el('div', { class: 'brand' }, el('img', { src: '../assets/bloom.svg', alt: '', width: 32, height: 32 }), 'Pelumi');


  /* Motion: short, only position and opacity, and nothing at all for who asked the system for less of it. */
  const EASE = 'cubic-bezier(.22,1,.36,1)', less = window.matchMedia('(prefers-reduced-motion: reduce)');
  const move = (node, frames, duration = 320, more) => (less.matches ? null : node.animate(frames, { duration, easing: EASE, fill: 'backwards', ...more }));
  const rise = (node, delay = 0, from = 'translateY(12px)', opacity = 0) => move(node, [{ opacity, transform: from }, { opacity: 1, transform: 'none' }], 420, { delay });
  /** Changes what is inside of a box, and the box goes to its new height instead of jumping. */
  function resize(box, change) {
    const before = box.offsetHeight;
    change();
    const after = box.offsetHeight;
    if (box.isConnected && before && before !== after) move(box, [{ height: before + 'px', overflow: 'clip' }, { height: after + 'px', overflow: 'clip' }], 300);
    if (box.isConnected) for (const child of box.children) move(child, [{ opacity: 0 }, { opacity: 1 }], 240);
  }
  const say = (box, node) => resize(box, () => box.replaceChildren(node));
  const swap = (act, ...buttons) => { act.replaceChildren(...buttons); if (act.isConnected) buttons.forEach((b, i) => move(b, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], 220, { delay: 30 * i })); };
  // Where the mark of the chosen button was, and the numbers that were on the screen, to go on from there.
  const marks = new Map(), numbers = new Map();
  /** The mark slides from the button that was chosen before to the one that is now. */
  function slide(within) {
    for (const group of within.querySelectorAll('[data-slide]')) {
      const id = group.dataset.slide, chosen = group.querySelector('[aria-pressed=true],[aria-current]'), old = marks.get(id);
      if (!chosen) continue;
      const now = { left: chosen.offsetLeft, width: chosen.offsetWidth, name: chosen.dataset.name };
      marks.set(id, now);
      // On a phone the row scrolls, and the chosen one has to be in it.
      group.scrollLeft = old ? old.scroll || 0 : 0;
      const hidden = Math.min(0, now.left - 16 - group.scrollLeft) || Math.max(0, now.left + now.width + 16 - group.scrollLeft - group.clientWidth);
      if (hidden) group.scrollBy({ left: hidden, behavior: less.matches || !old ? 'instant' : 'smooth' });
      group.addEventListener('scroll', () => { now.scroll = group.scrollLeft; }, { passive: true });
      now.scroll = group.scrollLeft;
      if (!old || old.name === now.name) continue;
      move(chosen, [{ transform: `translateX(${old.left - now.left}px)`, width: old.width + 'px' }, { transform: 'none', width: now.width + 'px' }], 380, { pseudoElement: '::before' });
    }
  }
  /** Numbers go from the one that was there to the new one. */
  function run(within) {
    for (const node of within.querySelectorAll('[data-number]')) {
      const { n, format } = node.count, id = node.dataset.number, from = numbers.get(id) ?? 0;
      numbers.set(id, n);
      if (less.matches || from === n) continue;
      const start = performance.now();
      const step = (time) => {
        const part = Math.min(1, Math.max(0, time - start) / 600), value = from + (n - from) * (1 - (1 - part) ** 4);
        node.textContent = format(part === 1 ? n : Number.isInteger(n) && Number.isInteger(from) ? Math.round(value) : value);
        if (part < 1 && node.isConnected) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }
  function grow(within) {
    for (const plot of within.querySelectorAll('.plot')) {
      const all = plot.querySelectorAll('.mark');
      all.forEach((m, i) => move(m, [{ transform: 'scaleY(0)' }, { transform: 'none' }], 560, { delay: 80 + (240 * i) / all.length }));
      plot.querySelectorAll('.value').forEach((v) => move(v, [{ opacity: 0 }, { opacity: 1 }], 300, { delay: 560 }));
    }
    for (const list of within.querySelectorAll('.rows')) list.querySelectorAll('i').forEach((b, i) => move(b, [{ transform: 'scaleX(0)' }, { transform: 'none' }], 560, { delay: 80 + 40 * i }));
  }
  /** A new page: its parts come in one after the other. With `opacity` they take the place of a page like it, so nothing goes blank. */
  function enter(content, from, opacity) {
    [...content.children].flatMap((c) => (c.matches('.panels') ? [...c.children] : c)).forEach((c, i) => rise(c, opacity ? 0 : 40 * Math.min(i, 6), from, opacity));
    grow(content);
  }
  /** Where each part and each line is, inside of the one that holds it. */
  function places(content) {
    const top = (n) => n.getBoundingClientRect().top;
    return new Map([...content.querySelectorAll('[data-key]')].map((n) => {
      const holder = n.parentElement.closest('[data-key]');
      return [(holder ? holder.dataset.key + '/' : '') + n.dataset.key, { node: n, at: top(n) - top(holder || content) }];
    }));
  }
  /** The same page with something new: what stayed slides to its place and what came appears. */
  function shift(content, before) {
    for (const [id, { node, at }] of places(content)) {
      const old = before.get(id);
      if (!old) rise(node);
      else if (Math.abs(old.at - at) > 1) move(node, [{ transform: `translateY(${old.at - at}px)` }, { transform: 'none' }], 380);
    }
  }

  const gate = (...children) => {
    const box = el('div', {}, brand(), ...children), again = root.querySelector('.gate:not(.opening)');
    show(el('div', { class: 'gate' }, box));
    if (again) [...box.children].slice(1).forEach((c, i) => rise(c, 30 * i, 'translateY(6px)')); else rise(box);
  };
  const { url, key } = window.PAINEL;
  if (!key) return gate(el('h1', {}, 'Painel'), el('p', {}, 'O painel ainda não foi ligado.'));

  // An AI asking for access opens this page with its request in the address. It waits here until the login and the code are done.
  const ASKING = 'pelumi-painel-ia';
  const asked = new URLSearchParams(location.search);
  if (asked.get('response_type') === 'code' && asked.has('client_id')) sessionStorage.setItem(ASKING, JSON.stringify({ at: Date.now(), ...Object.fromEntries(asked) }));

  // Kept only in this tab: closing it is leaving.
  const auth = window.supabase.createClient(url, key, {
    auth: { flowType: 'pkce', storage: window.sessionStorage, storageKey: 'pelumi-painel', detectSessionInUrl: true },
  }).auth;

  class Refused extends Error {}
  async function ask(action, args) {
    const { data } = await auth.getSession();
    if (!data.session) throw new Refused('login');
    const response = await fetch(url + '/functions/v1/painel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: key, Authorization: 'Bearer ' + data.session.access_token },
      body: JSON.stringify({ action, ...args }),
    });
    const answer = await response.json().catch(() => ({}));
    if (response.ok) return answer;
    if (['login', 'account', 'code'].includes(answer.error)) throw new Refused(answer.error);
    throw Error(answer.error || 'server');
  }

  /* Login */
  const wrong = (text) => el('p', { class: 'wrong', role: 'alert' }, text);
  // Only this tab. The other sessions of the account are not touched here.
  async function leave() {
    await auth.signOut({ scope: 'local' }).catch(() => {});
    sessionStorage.clear();
    marks.clear();
    numbers.clear();
    Object.assign(state, { tab: 'metrics', part: 'reports', kind: null, state: null, page: 0, month: null, kept: {} });
    role = null;
    clearTimeout(idle);
    welcome();
  }
  const other = () => el('button', { class: 'plain', onclick: leave }, 'Entrar com outra conta');
  function welcome(message) {
    gate(el('h1', {}, 'Painel'), el('p', {}, 'Só para quem cuida do Pelumi.'), message && wrong(message),
      el('button', { class: 'btn', onclick: async () => {
        const { error } = await auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
        if (error) welcome('Não foi possível abrir o login do Google. Tente de novo.');
      } }, 'Entrar com o Google'));
  }
  // The drawing is made here, so the secret goes nowhere else.
  function qr(text) {
    const code = window.qrcode(0, 'M');
    code.addData(text);
    code.make();
    const n = code.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path d="${d}"/></svg>`);
  }
  function codeForm(...before) {
    const input = el('input', { class: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, 'aria-label': 'Código de 6 números' });
    const said = el('div', {}), button = el('button', { class: 'btn' }, 'Entrar');
    const form = el('form', { onsubmit: async (e) => {
      e.preventDefault();
      const typed = input.value.replace(/\D/g, '');
      if (typed.length !== 6 || button.disabled) return;
      button.disabled = true;
      try {
        await ask('code', { typed });
        return start();
      } catch (error) {
        if (error instanceof Refused) return refused(error);
        button.disabled = false;
        input.value = '';
        input.focus();
        move(input, [0, -8, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), 360, { easing: 'ease-out' });
        say(said, wrong({ wrong: 'Código errado, vencido ou já usado. Digite o próximo que aparecer no aplicativo.', wait: 'Muitas tentativas. Espere 1 hora e tente de novo.' }[error.message] || 'O painel não respondeu. Tente de novo.'));
      }
    } }, input, said, button);
    input.addEventListener('input', () => { if (input.value.replace(/\D/g, '').length === 6) form.requestSubmit(); });
    gate(...before, form, other());
    input.focus();
  }
  async function askCode(linked) {
    if (linked) return codeForm(el('h1', {}, 'Digite o código'), el('p', {}, 'Abra o aplicativo autenticador e digite os 6 números do painel do Pelumi.'));
    let secret;
    try {
      ({ secret } = await ask('link'));
    } catch (e) {
      if (e.message !== 'late') throw e;
      return gate(el('h1', {}, 'O prazo acabou'), el('p', {}, 'O autenticador precisa ser ligado em até 1 dia depois que a conta é liberada. Peça para liberar de novo.'), other());
    }
    codeForm(el('h1', {}, 'Proteja o painel'),
      el('p', {}, 'Leia o desenho com o Google Authenticator, o 1Password ou outro autenticador. Depois digite os 6 números.'),
      el('img', { class: 'qr', src: qr(`otpauth://totp/Pelumi:Painel?secret=${secret}&issuer=Pelumi`), alt: 'Código QR para o autenticador' }),
      el('details', {}, el('summary', {}, 'Não consigo ler o desenho'), el('p', {}, 'Digite esta chave no autenticador:'), el('span', { class: 'secret' }, secret)));
  }
  async function start() {
    if (!root.firstChild) show(el('div', { class: 'gate opening', role: 'status', 'aria-label': 'Abrindo o painel' }, el('img', { src: '../assets/bloom.svg', alt: '', width: 72, height: 72 })));
    try {
      const { data } = await auth.getSession();
      const back = new URLSearchParams(location.search);
      if (back.size) history.replaceState(null, '', location.pathname);
      if (!data.session) return welcome(back.has('error') || back.has('code') ? 'O login não terminou. Tente de novo.' : null);
      const entry = await ask('enter');
      if (!entry.code) return await askCode(entry.linked);
      open(entry.role);
    } catch (e) { refused(e); }
  }
  function refused(e) {
    if (e instanceof Refused && e.message === 'account') return gate(el('h1', {}, 'Sem acesso'), el('p', {}, 'Esta conta não está na lista de quem pode abrir o painel.'), other());
    if (e instanceof Refused && e.message === 'code') return start();
    if (e instanceof Refused) return welcome('Entre de novo para continuar.');
    gate(el('h1', {}, 'Não abriu'), el('p', {}, 'O painel não respondeu. Confira a internet e tente de novo.'), el('button', { class: 'btn', onclick: start }, 'Tentar de novo'), other());
  }

  /* Charts */
  // A name and a number for each mark, by mouse, touch or keyboard.
  function tipFor(plot, mark, title, lines) {
    const off = () => plot.querySelector('.tip')?.remove();
    const on = () => {
      off();
      const tip = el('div', { class: 'tip' }, el('b', {}, title), ...lines.map((l) => el('div', {}, l)));
      plot.append(tip);
      const a = plot.getBoundingClientRect(), b = mark.querySelector('.mark').getBoundingClientRect(), half = tip.offsetWidth / 2;
      tip.style.left = Math.min(a.width - half, Math.max(half, b.left - a.left + b.width / 2)) + 'px';
      tip.style.top = b.top - a.top - 26 + 'px';
    };
    for (const e of ['pointerenter', 'focus']) mark.addEventListener(e, on);
    for (const e of ['pointerleave', 'blur']) mark.addEventListener(e, off);
  }
  function scale(max) {
    if (max <= 4) return [4, 1];
    const step = [1, 2, 2.5, 5, 10].map((n) => n * 10 ** Math.floor(Math.log10(max / 4))).find((n) => n * 4 >= max && (n >= 10 || Number.isInteger(n)));
    return [step * 4, step];
  }
  /** Columns over time: one series, so the title says what it is. `items`: {title, tick, value, lines}. */
  function columns(items, format = number) {
    const W = Math.max(320, Math.min(1080, root.clientWidth * 0.82)), H = 250, bottom = 26, top = 20;
    const [max, step] = scale(Math.max(0, ...items.map((i) => i.value)));
    const ticks = [0, 1, 2, 3, 4].map((n) => n * step), left = 14 + 8 * Math.max(...ticks.map((t) => format(t).length));
    const y = (v) => top + (H - bottom - top) * (1 - v / max), band = (W - left) / items.length, w = Math.min(24, Math.max(1.5, band - 2));
    const peak = items.reduce((a, b, i) => (b.value > items[a].value ? i : a), 0), every = Math.ceil(items.length / Math.max(2, Math.floor((W - left) / 78)));
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': 'Gráfico de colunas' });
    for (const t of ticks) svg.append(el('svg:line', { class: t ? 'grid' : 'base', x1: left, x2: W, y1: y(t), y2: y(t) }), el('svg:text', { x: left - 10, y: y(t) + 4, 'text-anchor': 'end' }, format(t)));
    const plot = el('div', { class: 'plot' }, svg);
    items.forEach((item, i) => {
      const x = left + band * i + (band - w) / 2, h = y(0) - y(item.value), r = Math.min(4, h, w / 2);
      const mark = el('svg:g', { tabindex: 0, role: 'img', 'aria-label': [item.title, ...item.lines].join(', ') },
        el('svg:rect', { x: left + band * i, y: top, width: band, height: H - bottom - top, fill: 'transparent' }),
        el('svg:path', { class: 'mark', d: `M${x} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z` }));
      svg.append(mark);
      tipFor(plot, mark, item.title, item.lines);
      if (i === peak && item.value) svg.append(el('svg:text', { class: 'value', x: Math.min(W - 4 * format(item.value).length, x + w / 2), y: y(item.value) - 7, 'text-anchor': 'middle' }, format(item.value)));
      if ((items.length - 1 - i) % every === 0) svg.append(el('svg:text', { x: Math.min(W - 4 * item.tick.length, x + w / 2), y: H - 6, 'text-anchor': 'middle' }, item.tick));
    });
    return plot;
  }
  /** Names with a bar and a number. */
  function bars(items, format = number) {
    const max = Math.max(1, ...items.map((i) => i.value));
    return el('ul', { class: 'rows' }, items.map((i) => {
      const bar = el('i', {});
      if (!i.value) bar.style.minWidth = 0;
      bar.style.width = (100 * i.value) / max + '%';
      return el('li', {}, el('span', {}, i.name), bar, el('span', {}, el('b', {}, format(i.value)), i.note && el('em', {}, i.note)));
    }));
  }
  const table = (heads, lines, name = 'Ver em tabela') => el('details', {}, el('summary', {}, name), el('div', { class: 'scroll' }, el('table', {},
    el('thead', {}, el('tr', {}, heads.map((h) => el('th', { scope: 'col' }, h)))), el('tbody', {}, lines.map((l) => el('tr', {}, l.map((c) => el('td', {}, c))))))));
  const panel = (title, ...children) => el('section', { class: 'panel', 'data-key': title }, el('h2', {}, title), ...children);
  const wide = (node) => (node.classList.add('wide'), node);
  /** A number that runs when it changes. */
  const count = (n, format = number) => ({ n: Number(n), format });
  const tiles = (...items) => el('div', { class: 'tiles' }, items.map(([name, value, note]) => {
    const strong = el('strong', value.format && { 'data-number': state.tab + name }, value.format ? value.format(value.n) : value);
    strong.count = value;
    return el('div', {}, el('span', {}, name), strong, note && el('small', {}, note));
  }));
  /** `id` is the same each time it is drawn, so the mark knows from where it comes. */
  const pick = (id, options, current, change) => el('div', { class: 'pick', 'data-slide': id }, options.map(([value, name]) => el('button', { 'data-name': name, 'aria-pressed': String(value === current), onclick: () => value !== current && change(value) }, name)));
  const empty = (text) => el('p', {}, text);

  /* Panel */
  const NAMES = {
    home: 'Abertura', oferta: 'Tela de preço', entrar: 'Login', mapa: 'Perfil', rosto: 'Foto do rosto', nome: 'Nome', perfil: 'Pele', analise: 'Análise', onboarding: 'Boas-vindas',
    preparo: 'Preparo da foto', asiaticos: 'Produtos asiáticos', configuracoes: 'Configurações', 'compartilhar-rotina': 'Compartilhar rotina', 'rotina-completa': 'Rotina completa', 'prateleira-inicial': 'Pergunta da prateleira',
    notificacoes: 'Notificações', incomodos: 'Incômodos', recomendacoes: 'Recomendações', contagem: 'Contagem de produtos',
    ia: 'Inteligência artificial', indicacao: 'Indicação', tiktok: 'TikTok', youtube: 'YouTube', loja: 'Loja de apps',
    sync_failed: 'Falha ao sincronizar', app_error: 'Erro no app', checkout_failed: 'Compra com erro', login_failed: 'Login com erro', paywall_failed: 'Tela de preço com erro',
    avaliar_pele: 'Avaliar a pele', foto_rosto: 'Foto do rosto', camera_busca: 'Busca pela câmera', dia_do_progresso: 'Dia do calendário', mes_do_progresso: 'Mês do calendário', convite_avaliar: 'Convite para avaliar',
    avaliar_na_loja: 'Avaliar na loja', critica_ou_sugestao: 'Abrir crítica ou sugestão', critica_enviada: 'Crítica enviada', trocar_sugestao: 'Trocar sugestão', sugestao_comprada: 'Sugestão comprada', promocao: 'Promoção', desconto_aberto: 'Desconto aberto', desconto_aceito: 'Desconto aceito',
  };
  const named = (id) => NAMES[id] || (id[0].toUpperCase() + id.slice(1)).replace(/[_-]/g, ' ');
  const ENVIRONMENTS = [['real', 'App das lojas'], ['teste', 'Testes']];
  const state = { tab: 'metrics', environment: 'real', days: 30, part: 'reports', kind: null, state: null, page: 0, month: null, kept: {} };
  // Where the person was goes with the login: only in this tab, and it leaves when they leave.
  const PLACE = 'pelumi-painel-lugar';
  function remember() {
    const { kept, ...place } = state;
    sessionStorage.setItem(PLACE, JSON.stringify(place));
  }
  function goBack() {
    let place = {};
    try { place = JSON.parse(sessionStorage.getItem(PLACE)) || {}; } catch { /* Starts from the beginning. */ }
    const good = (name, options) => { if (options.includes(place[name])) state[name] = place[name]; };
    good('tab', Object.keys(TABS).filter((id) => !TABS[id].owner || role === 'dono'));
    good('environment', ENVIRONMENTS.map(([id]) => id));
    good('days', [7, 30, 90]);
    good('part', PARTS.map(([id]) => id));
    good('kind', HISTORY_KINDS.map(([id]) => id));
    good('state', STATES.map(([id]) => id));
    if (Number.isInteger(place.page) && place.page >= 0 && place.page <= 1000) state.page = place.page;
    if (/^20[2-9]\d-(0\d|1[0-2])$/.test(place.month)) state.month = place.month;
  }
  let role, turn = 0, idle;

  function metricsPage(data) {
    if (!data.ready) return [empty('Falta ligar o PostHog ao painel.')];
    const mine = (r) => r.ambiente === state.environment && (r.dias === undefined || r.dias === state.days);
    const t = data.totals.find(mine);
    if (!t) return [empty(state.environment === 'real' ? 'O app das lojas ainda não mandou dados neste período.' : 'Nenhum teste neste período.')];
    const usage = (kind) => data.usage.filter((r) => mine(r) && r.tipo === kind);
    const share = (n, of) => (of ? Math.round((100 * n) / of) + '%' : 'Sem dados');
    const part = (n, of) => (of ? count(Math.round((100 * n) / of), (v) => v + '%') : share(n, of));
    const last = today(), found = new Map(data.days.filter(mine).map((r) => [r.dia, r]));
    const span = Array.from({ length: state.days }, (_, i) => {
      const date = new Date(last + 'T12:00:00Z');
      date.setUTCDate(date.getUTCDate() - (state.days - 1 - i));
      const iso = date.toISOString().slice(0, 10);
      return { iso, ...{ abriram: 0, comecaram: 0, compraram: 0 }, ...found.get(iso) };
    });
    const steps = [['Começaram as perguntas', t.comecaram], ['Viram o preço', t.viram_oferta], ['Abriram o pagamento', t.abriram_pagamento], ['Compraram', t.compraram]];
    const list = (title, kind, nothing) => {
      const items = usage(kind);
      return panel(title, items.length ? bars(items.slice(0, 8).map((r) => ({ name: named(r.nome), value: r.aparelhos }))) : empty(nothing),
        items.length > 0 && table(['Nome', 'Aparelhos', 'Vezes'], items.map((r) => [named(r.nome), number(r.aparelhos), number(r.vezes)])));
    };
    return [
      tiles(['Aparelhos que usaram', count(t.ativos)], ['Compraram', count(t.compraram), plural(t.comecaram, 'começou', 'começaram') + ' as perguntas'],
        ['Voltaram no dia seguinte', part(t.voltaram_dia1, t.base_dia1), t.base_dia1 ? `${number(t.voltaram_dia1)} de ${number(t.base_dia1)}` : 'Aparece 2 dias depois do primeiro uso'],
        ['Voltaram no sétimo dia', part(t.voltaram_dia7, t.base_dia7), t.base_dia7 ? `${number(t.voltaram_dia7)} de ${number(t.base_dia7)}` : 'Aparece 8 dias depois do primeiro uso']),
      el('div', { class: 'panels' },
        wide(panel('Aparelhos que abriram o app por dia', columns(span.map((r) => ({ title: day(r.iso), tick: day(r.iso), value: r.abriram, lines: [plural(r.abriram, 'aparelho abriu', 'aparelhos abriram'), plural(r.comecaram, 'começou', 'começaram') + ' as perguntas', plural(r.compraram, 'comprou', 'compraram')] }))),
          table(['Dia', 'Abriram', 'Começaram', 'Compraram'], span.filter((r) => found.has(r.iso)).reverse().map((r) => [day(r.iso), number(r.abriram), number(r.comecaram), number(r.compraram)])))),
        panel('Das perguntas até a compra', bars(steps.map(([name, value]) => ({ name, value, note: t.comecaram ? share(value, t.comecaram) : null })))),
        list('De onde vieram', 'origem', 'Ninguém respondeu essa pergunta ainda.'),
        list('Telas mais vistas', 'tela', 'Nenhuma tela ainda.'),
        list('Funções mais usadas', 'funcao', 'Nenhuma função usada ainda.'),
        wide(list('Erros', 'erro', 'Nenhum erro neste período.'))),
    ];
  }

  /* Spending */
  const CATEGORIES = { ia: 'IA', servidores: 'Servidores', divulgacao: 'Divulgação', lojas: 'Lojas de apps', ferramentas: 'Ferramentas', pessoas: 'Pessoas', impostos: 'Impostos e contador', outros: 'Outros' };
  const reais = (n) => money(n, 'BRL');
  /** "1.234,56", "1234,56", "1.234" and "12.50" as people write them. Null when it is not a value. */
  function amount(text) {
    let t = text.replace(/R\$|\s/g, '');
    if (t.includes(',')) t = t.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const n = /^\d{1,8}(\.\d{1,2})?$/.test(t) ? Number(t) : 0;
    return n > 0 && n <= 10000000 ? n : null;
  }
  const again = () => { state.kept = Object.fromEntries(Object.entries(state.kept).filter(([k]) => !k.startsWith('sales'))); draw(); };
  /** One of a month, or one that repeats: it has a day of the month in place of a date. */
  function spendingForm(item, close) {
    const every = 'day' in item;
    const field = (name, input) => el('label', {}, name, input);
    const name = el('input', { maxlength: 80, required: true, value: item.name || '', placeholder: 'Ex.: Supabase' });
    const value = el('input', { inputmode: 'decimal', required: true, value: item.amount ? Number(item.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '', placeholder: '0,00' });
    const date = every ? el('input', { type: 'number', required: true, min: 1, max: 31, value: item.day }) : el('input', { type: 'date', required: true, min: '2020-01-01', max: '2099-12-31', value: item.date });
    const repeat = el('input', { type: 'checkbox' });
    const category = el('select', {}, Object.entries(CATEGORIES).map(([id, label]) => el('option', { value: id, selected: id === (item.category || 'ia') }, label)));
    const said = el('div', {}), save = el('button', { class: 'go' }, 'Salvar');
    const form = el('form', { class: 'form', onsubmit: async (e) => {
      e.preventDefault();
      const entry = { name: name.value.trim(), amount: amount(value.value), ...(every ? { day: Number(date.value) } : { date: date.value }), category: category.value, ...(repeat.checked && { repeat: true }) };
      if (!entry.name || !entry.amount || !date.value || !date.checkValidity()) return say(said, wrong(!entry.name ? 'Diga o que foi pago.' : !entry.amount ? 'Escreva o valor em reais, como 1.234,56.' : every ? 'Escolha um dia de 1 a 31.' : 'Escolha o dia.'));
      save.disabled = true;
      save.textContent = 'Salvando';
      try {
        await ask(every ? 'repeat-edit' : 'spend', { ...(item.id && { id: item.id }), ...entry });
        // Shows the month where it went.
        if (!every) state.month = entry.date.slice(0, 7);
        again();
      } catch (e2) {
        if (e2 instanceof Refused) return refused(e2);
        save.disabled = false;
        save.textContent = 'Salvar';
        say(said, wrong(e2.message === 'gone' ? 'Este gasto já foi apagado.' : e2.message === 'old' ? 'Para repetir, o dia precisa ser dos últimos 12 meses.' : 'Não salvou. Tente de novo.'));
      }
    } }, field('O que foi pago', name), field('Valor em reais', value), field(every ? 'Dia do mês' : 'Dia', date), field('Tipo', category),
    every || item.repeat ? el('p', { class: 'hint' }, every ? 'Muda os próximos meses. O que já foi lançado fica como está.' : 'Muda só este mês. Os próximos ficam em Repetem todo mês.')
      : el('label', { class: 'check' }, repeat, 'Repete todo mês, neste dia'), said,
    el('div', { class: 'act' }, save, el('button', { type: 'button', onclick: close }, 'Cancelar')));
    form.noValidate = true;
    return form;
  }
  function spendingPart(data) {
    const now = data.months.at(-1), month = now.month.slice(0, 7), last = month === today().slice(0, 7);
    const turnTo = (n) => () => { state.month = monthsFrom(month, n); draw(`translateX(${24 * n}px)`); };
    const place = el('div', {}), every = el('div', {});
    /** Two buttons, and the second one asks again before it does it. */
    const actions = (item, where, name, sure, action) => {
      const act = el('div', { class: 'act' });
      const usual = () => swap(act, el('button', { onclick: () => edit(item, where) }, 'Editar'), el('button', { onclick: () => {
        swap(act, el('button', { class: 'stop', onclick: async (e) => {
          e.target.disabled = true;
          try { await ask(action, { id: item.id }); again(); }
          catch (e2) { if (e2 instanceof Refused) return refused(e2); if (e2.message === 'gone') again(); else usual(); }
        } }, sure), el('button', { onclick: usual }, 'Voltar'));
      } }, name));
      usual();
      return act;
    };
    const list = () => {
      place.replaceChildren(
        el('div', { class: 'act' }, el('button', { class: 'go', onclick: () => edit({ date: last ? today() : month + '-01' }) }, 'Cadastrar gasto')),
        data.items.length ? el('ul', { class: 'spent' }, data.items.map((item) => el('li', { 'data-key': item.id }, el('div', {}, el('b', {}, item.name), el('span', {}, `${CATEGORIES[item.category]} · ${day(item.date)}${item.repeat ? ' · todo mês' : ''}`)), el('strong', {}, reais(item.amount)),
          actions(item, place, 'Apagar', item.repeat ? 'Sim, apagar só este mês' : 'Sim, apagar', 'unspend')))) : empty('Nenhum gasto neste mês.'));
      every.replaceChildren(el('p', {}, el('b', {}, reais((data.repeats || []).reduce((a, r) => a + Number(r.amount), 0))), ' por mês. Cada um entra sozinho no seu dia.'),
        el('ul', { class: 'spent' }, (data.repeats || []).map((r) => el('li', { 'data-key': r.id }, el('div', {}, el('b', {}, r.name), el('span', {}, `${CATEGORIES[r.category]} · dia ${r.day} · próximo em ${day(r.next)}`)), el('strong', {}, reais(r.amount)),
          actions(r, every, 'Parar', 'Sim, parar de repetir', 'repeat-stop')))));
    };
    const edit = (item, where = place) => { list(); resize(where, () => where.replaceChildren(spendingForm(item, () => resize(where, list)))); where.querySelector('input').focus(); };
    list();
    const by = Object.entries(CATEGORIES).map(([id, name]) => ({ name, value: data.items.filter((i) => i.category === id).reduce((a, i) => a + Number(i.amount), 0) })).filter((i) => i.value).sort((a, b) => b.value - a.value);
    const did = { create: 'cadastrou', edit: 'alterou', delete: 'apagou', repeat: 'pôs para repetir todo mês', 'repeat-edit': 'alterou os próximos meses de', 'repeat-stop': 'parou de repetir' };
    const shown = { name: (v) => v, amount: reais, date: (v) => day(v), day: (v) => 'dia ' + v, category: (v) => CATEGORIES[v] };
    const changed = (a, b) => Object.keys(shown).filter((k) => a[k] !== b[k]).map((k) => `de ${shown[k](a[k])} para ${shown[k](b[k])}`).join(', ');
    const how = (s) => `${s.name}, ${reais(s.amount)}, ${s.day ? 'dia ' + s.day : day(s.date)}, ${CATEGORIES[s.category]}`;
    return [
      el('div', { class: 'month' }, el('button', { 'aria-label': 'Mês anterior', disabled: month <= '2020-01', onclick: turnTo(-1) }, '‹'), el('b', {}, monthName(month)), el('button', { 'aria-label': 'Próximo mês', disabled: month >= '2099-12', onclick: turnTo(1) }, '›')),
      wide(tiles(['Vendas líquidas', count(now.earned, reais), 'Depois da loja e dos impostos'], ['Gastos', count(now.spent, reais), plural(data.items.length, 'lançamento', 'lançamentos')], ['Resultado do mês', count(now.result, reais), 'Vendas líquidas menos gastos'])),
      data.outside > 0 && wrong(plural(data.outside, 'venda ficou', 'vendas ficaram') + ' fora desta conta, por estar em outra moeda ou sem o valor líquido.'),
      el('div', { class: 'panels' }, wide(panel('Gastos do mês', place)),
        data.repeats?.length > 0 && wide(panel('Repetem todo mês', every)),
        by.length > 1 && wide(panel('Gastos por tipo', bars(by, reais))),
        wide(panel('Últimos 12 meses', table(['Mês', 'Vendas líquidas', 'Gastos', 'Resultado'], [...data.months].reverse().map((m) => [monthName(m.month.slice(0, 7)), reais(m.earned), reais(m.spent), reais(m.result)])),
          data.changes.length > 0 && el('details', {}, el('summary', {}, 'Quem mudou os gastos'), el('ul', { class: 'steps' }, data.changes.map((c) => el('li', {}, el('span', {}, moment(c.at)),
            `${c.via === 'Painel' ? 'Pelo painel' : c.via}: ${did[c.action]} ${c.before && c.after ? c.before.name + ': ' + changed(c.before, c.after) : how(c.before || c.after)}`))))))),
    ];
  }
  /** Paid with credits, so it is shown by itself and never enters the result of the month. */
  function creditsPart(data) {
    const dollars = (n) => money(n, 'USD'), now = data.months.at(-1), name = monthName(now.month.slice(0, 7));
    return wide(panel('Créditos da Anthropic',
      el('p', {}, el('b', {}, dollars(now.cost)), ` em ${name}, em ${plural(now.calls, 'resposta', 'respostas')} da IA do app. Não entra nos gastos nem no resultado do mês.`),
      now.unpriced > 0 && wrong(plural(now.unpriced, 'resposta ficou', 'respostas ficaram') + ' fora desta conta, porque o preço do modelo ainda não está cadastrado.'),
      data.models.length > 0 && table(['Modelo', 'Respostas', 'Pesquisas na internet', 'Valor'], data.models.map((m) => [m.model, number(m.calls), number(m.searches), m.cost == null ? 'Sem preço' : dollars(m.cost)]), 'Por modelo'),
      data.months.some((m) => m.calls) && table(['Mês', 'Respostas', 'Valor'], [...data.months].reverse().map((m) => [monthName(m.month.slice(0, 7)), number(m.calls), dollars(m.cost)]), 'Últimos 12 meses'),
      el('p', {}, (data.since ? 'Estimativa pelo uso do servidor desde ' + day(data.since) + ' e pelo preço público. ' : 'A contagem começa na próxima vez que a IA do app for usada. ') + 'O uso anterior e o de fora do app só aparecem no console.'),
      el('p', {}, el('a', { class: 'plain', href: 'https://platform.claude.com/spending/cost', target: '_blank', rel: 'noopener noreferrer' }, 'Ver o valor exato no console'))));
  }
  function aiPart(list) {
    const address = url + '/functions/v1/painel-mcp', said = el('div', {});
    return wide(panel('Acesso da IA aos gastos',
      el('p', {}, 'O Claude pode ver, cadastrar, alterar e apagar gastos por você, também os que se repetem. Ele não vê usuários, comunidade nem métricas.'),
      list.length > 0 && el('ul', { class: 'spent' }, list.map((a) => el('li', {}, el('div', {}, el('b', {}, a.name), el('span', {}, `Desde ${moment(a.since)} · ${a.used ? 'usado em ' + moment(a.used) : 'ainda não usado'}`)),
        el('div', { class: 'act' }, el('button', { onclick: async (e) => {
          e.target.disabled = true;
          try { await ask('ai-end', { id: a.id }); again(); } catch (e2) { if (e2 instanceof Refused) return refused(e2); if (e2.message === 'gone') return again(); e.target.disabled = false; said.replaceChildren(wrong('Não deu certo. Tente de novo.')); }
        } }, 'Tirar o acesso'))))), said,
      el('details', { open: !list.length }, el('summary', {}, 'Como ligar'),
        el('ol', {}, el('li', {}, 'No Claude, abra Configurações, Conectores e adicione um conector personalizado.'), el('li', {}, 'Cole este endereço, que não é segredo:', el('span', { class: 'secret' }, address)),
          el('li', {}, 'O Claude abre esta página. Entre, digite o código e toque em Permitir.'))),
    ));
  }
  /** After the login and the code: an AI wants in, and only the owner says yes. */
  async function consent(request) {
    const done = () => sessionStorage.removeItem(ASKING);
    const { at, ...given } = request;
    const wanted = Object.fromEntries(['client_id', 'redirect_uri', 'code_challenge', 'code_challenge_method', 'resource'].filter((k) => k in given).map((k) => [k, given[k]]));
    const back = () => { done(); open(role); };
    const plain = (title, text) => gate(el('h1', {}, title), el('p', {}, text), el('button', { class: 'btn', onclick: back }, 'Abrir o painel'));
    if (role !== 'dono') return plain('Sem permissão', 'Só o dono do painel pode dar acesso a uma IA.');
    let name;
    try { ({ name } = await ask('ai-ask', wanted)); }
    catch (e) { if (e instanceof Refused) return refused(e); return e.message === 'request' ? plain('Pedido recusado', 'Este pedido de acesso não veio de um aplicativo conhecido.') : refused(e); }
    // The address was checked by the server just now.
    const answer = (more) => {
      const to = new URL(given.redirect_uri);
      for (const [k, v] of Object.entries({ ...more, iss: location.origin, ...(given.state && { state: given.state }) })) to.searchParams.set(k, v);
      done();
      location.assign(to.href);
      gate(el('h1', {}, 'Pronto'), el('p', {}, 'Volte para o ' + name + '. Esta página já pode ser fechada.'));
    };
    const said = el('div', {});
    gate(el('h1', {}, name + ' quer acesso aos gastos'),
      el('p', {}, 'Ele vai poder ver as vendas líquidas do mês e ver, cadastrar, alterar e apagar gastos. Não vai ver usuários, comunidade nem métricas.'),
      el('p', {}, 'Permita só se foi você quem pediu agora. A resposta vai para ' + new URL(given.redirect_uri).hostname + '. Você pode tirar o acesso no Faturamento quando quiser.'),
      said, el('button', { class: 'btn', onclick: async (e) => {
        e.target.disabled = true;
        try { const { code } = await ask('ai-allow', wanted); answer({ code }); }
        catch (e2) { if (e2 instanceof Refused) return refused(e2); e.target.disabled = false; said.replaceChildren(wrong('Não deu certo. Tente de novo.')); }
      } }, 'Permitir'), el('button', { class: 'plain', onclick: () => answer({ error: 'access_denied' }) }, 'Não permitir'));
  }

  function moneyPage(data) {
    return [...(data.money ? spendingPart(data.money) : []), ...(data.money ? [el('h2', { class: 'part' }, 'Vendas e assinantes')] : []), ...salesPage(data.sales), data.credits && el('div', { class: 'panels ai' }, creditsPart(data.credits)), data.ai && el('div', { class: 'panels ai' }, aiPart(data.ai))];
  }
  function salesPage(data) {
    if (!data.events) return [empty(state.environment === 'real' ? 'Ainda não houve nenhuma venda. A primeira aparece aqui sozinha.' : 'Nenhuma compra de teste chegou ainda.')];
    // Each currency by itself: adding them up would need a rate that nobody was paid.
    const currencies = [...new Set(data.months.map((m) => m.currency))].sort((a, b) => (b === 'BRL') - (a === 'BRL') || a.localeCompare(b)), now = today().slice(0, 7);
    const span = Array.from({ length: 12 }, (_, i) => monthsFrom(now, i - 11));
    const plan = (id) => (/year|annual|anual/.test(id || '') ? 'Anual' : /month|mensal/.test(id || '') ? 'Mensal' : id || 'Sem nome') + (/_b_/.test(id || '') ? ' (preço B)' : '');
    return [
      data.without_value > 0 && wrong(plural(data.without_value, 'evento chegou', 'eventos chegaram') + ' sem valor. O total está menor que o real: confira na loja.'),
      tiles(['Assinantes pagando', count(data.paying)], ['Nos dias grátis', count(data.trying)], ['Já cancelaram', count(data.leaving), 'Ainda têm acesso até vencer'], ['Último aviso da loja', day(new Date(data.last).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })), moment(data.last).split(', ').pop()]),
      el('div', { class: 'panels' }, currencies.map((currency) => {
        const mine = data.months.filter((m) => m.currency === currency), by = new Map(mine.map((m) => [m.month.slice(0, 7), m]));
        const whole = (n) => Number(n).toLocaleString('pt-BR', { style: 'currency', currency, maximumFractionDigits: n % 1 ? 2 : 0 });
        const at = by.get(now) || { sold: 0, refunded: 0, left: 0, payments: 0 };
        return wide(panel(`Vendas por mês${currencies.length > 1 ? ' em ' + currency : ''}`,
          el('p', {}, `Neste mês: ${money(at.sold, currency)} em ${plural(at.payments, 'pagamento', 'pagamentos')}. Depois da loja, dos impostos e dos reembolsos, ficam ${money(at.left || 0, currency)}.`),
          columns(span.map((iso) => { const m = by.get(iso) || { sold: 0, refunded: 0, left: 0, payments: 0 }; return { title: monthName(iso), tick: monthName(iso, { month: 'short' }), value: m.sold, lines: [money(m.sold, currency) + ' vendidos', money(m.left || 0, currency) + ' líquidos', money(m.refunded, currency) + ' devolvidos'] }; }), whole),
          table(['Mês', 'Vendido', 'Devolvido', 'Líquido', 'Pagamentos'], [...mine].reverse().map((m) => [monthName(m.month.slice(0, 7)), money(m.sold, currency), money(m.refunded, currency), m.left == null ? 'Sem dados' : money(m.left, currency), number(m.payments)]))));
      }), data.plans.length > 0 && wide(panel('Assinantes por plano', bars(data.plans.map((p) => ({ name: plan(p.product), value: p.people })))))),
      el('p', {}, 'Os valores vêm do Superwall, na hora de cada compra. O valor que cai na conta é o do relatório da Apple e do Google.'),
    ];
  }

  const KINDS = { post: 'Publicação', comment: 'Comentário', profile: 'Perfil' };
  const PARTS = [['reports', 'Denúncias'], ['history', 'Histórico']];
  const HISTORY_KINDS = [[null, 'Tudo'], ['post', 'Publicações'], ['comment', 'Comentários']];
  const STATES = [[null, 'Todos'], ['live', 'No ar'], ['waiting', 'Esperando a IA'], ['out', 'Fora do ar'], ['blocked', 'Barrados'], ['deleted', 'Apagados']];
  const REASONS = { ofensa: 'ofensa', odio: 'ódio ou preconceito', sexual: 'conteúdo sexual', violencia: 'violência', ilegal: 'golpe ou venda ilegal', manipulacao: 'tentou enganar a IA', nome: 'nome com problema' };
  // One line for a post or a comment. `status` and `after` change between the reports and the history.
  const entry = (r, status, after) => {
      const said = el('div', {}), photos = el('div', { class: 'photos' });
      const tell = async (action, what, buttons) => {
        buttons.forEach((b) => (b.disabled = true));
        try { await ask(action, { kind: r.kind, target: r.target, ...what }); state.kept = { reports: { ...state.kept.reports, at: 0 } }; draw(); if (state.part === 'history') waitingNow(); }
        catch (e) { if (e instanceof Refused) return refused(e); buttons.forEach((b) => (b.disabled = false)); say(said, wrong(e.message === 'gone' ? 'Isto já foi apagado por quem escreveu.' : 'Não deu certo. Tente de novo.')); }
      };
      const decide = (choice, buttons) => tell('decide', { choice }, buttons);
      const act = el('div', { class: 'act' }), remove = () => el('button', { class: r.waiting && 'stop', onclick: () => {
        // The second touch is the one that counts.
        swap(act, el('button', { class: 'stop', onclick: () => decide('remove', [...act.children]) }, 'Sim, tirar do ar'), el('button', { onclick: usual }, 'Voltar'));
      } }, 'Tirar do ar');
      const keep = (name) => el('button', { onclick: () => decide('keep', [...act.children]) }, name);
      const suspend = () => el('button', { onclick: () => {
        swap(act, el('p', {}, 'Tudo que esta pessoa publicou some para os outros, e ela não publica mais. Dá para devolver a conta depois.'),
          el('button', { class: 'stop', onclick: () => tell('suspend', { on: true }, [...act.querySelectorAll('button')]) }, 'Sim, suspender'), el('button', { onclick: usual }, 'Voltar'));
      } }, 'Suspender conta');
      const usual = () => r.suspended ? swap(act, ...[r.waiting && el('button', { onclick: () => decide('remove', [...act.children]) }, 'Deixar fora do ar'),
        el('button', { onclick: () => tell('suspend', { on: false }, [...act.children]) }, 'Devolver a conta')].filter(Boolean)) : swap(act, ...(r.visible ? [r.waiting && keep('Manter no ar'), remove()] : [keep('Devolver ao ar'), r.waiting && el('button', { onclick: () => decide('remove', [...act.children]) }, 'Deixar fora do ar')]).filter(Boolean), suspend());
      usual();
      if (r.photos > 0) photos.append(el('button', { class: 'plain', onclick: async (e) => {
        e.target.disabled = true;
        try {
          const all = [];
          for (let slot = 0; slot < Math.min(3, r.photos); slot++) all.push((await ask('photo', { kind: r.kind, target: r.target, slot })).photo);
          const images = all.map((p) => el('img', { src: 'data:image/jpeg;base64,' + p, alt: 'Foto da publicação' }));
          await Promise.all(images.map((i) => i.decode().catch(() => {})));
          resize(photos, () => photos.replaceChildren(...images));
        } catch (e2) { if (e2 instanceof Refused) return refused(e2); e.target.disabled = false; say(said, wrong('As fotos não abriram. Tente de novo.')); }
      } }, r.photos === 1 ? 'Ver a foto' : `Ver as ${r.photos} fotos`));
      return el('article', { class: 'report', 'data-key': r.kind + r.target }, el('header', {}, el('b', {}, `${KINDS[r.kind]} de ${r.name || 'alguém sem nome'}`),
        el('span', {}, [...status, r.suspended && 'conta suspensa'].filter(Boolean).join(' · '))),
      r.about && el('p', { class: 'about' }, 'Em resposta a: ' + r.about), el('p', {}, r.body || 'Sem texto.'), r.photos > 0 && photos, after, said, act);
  };
  function reportsPage(data) {
    const line = (r) => entry(r, [plural(r.reports, 'denúncia', 'denúncias'), r.newest && moment(r.newest), r.visible ? 'no ar' : 'fora do ar', !r.waiting && (r.decision === 'keep' ? 'mantido pelo painel' : 'tirado pelo painel')]);
    const waiting = data.items.filter((r) => r.waiting), done = data.items.filter((r) => !r.waiting);
    return [el('div', { class: 'panels' },
      wide(panel('Para decidir', waiting.length ? waiting.map(line) : empty('Nenhuma denúncia esperando.'))),
      done.length > 0 && wide(panel('Já decididas', done.map(line))))];
  }

  function happened(e) {
    const why = REASONS[e.reason] ? ': ' + REASONS[e.reason] : '';
    if (e.event === 'deleted') return { autor: 'Quem escreveu apagou', publicacao: 'Saiu junto com a publicação' }[e.source] || 'Apagado direto no banco';
    if (e.event === 'held') return 'Escondido até a IA ler';
    if (e.source === 'ia') return e.event === 'approved' ? 'A IA aprovou' : 'A IA tirou do ar' + why;
    if (e.source === 'painel') return e.event === 'approved' ? 'O painel deixou no ar' : 'O painel tirou do ar';
    return (e.event === 'approved' ? 'Colocado no ar' : 'Tirado do ar') + ' direto no banco';
  }
  function historyPage(data) {
    const go = (change) => () => { Object.assign(state, { page: 0 }, change); draw(); };
    const choose = (options, name) => pick(name, options, state[name], (v) => go({ [name]: v })());
    const line = (r) => {
      // Of these only the fact is kept, without what was written.
      if (r.state === 'blocked') return el('article', { class: 'report' }, el('header', {}, el('b', {}, KINDS[r.kind] + (r.kind === 'post' ? ' barrada' : ' barrado')), el('span', {}, moment(r.written))),
        el('p', {}, `O filtro não deixou publicar por causa de “${r.word}”.`));
      const steps = r.events.length > 0 && el('ul', { class: 'steps' }, r.events.map((e) => el('li', {}, el('span', {}, moment(e.at)), happened(e))));
      if (r.state === 'deleted') return el('article', { class: 'report' }, el('header', {}, el('b', {}, KINDS[r.kind] + (r.kind === 'post' ? ' apagada' : ' apagado')), el('span', {}, moment(r.written))), steps);
      const now = { live: 'no ar', out: 'fora do ar' + (REASONS[r.reason] ? ': ' + REASONS[r.reason] : ''), waiting: r.visible ? 'no ar, esperando a IA' : 'escondido, esperando a IA' }[r.state];
      return entry(r, [moment(r.written), now, r.reports > 0 && plural(r.reports, 'denúncia', 'denúncias')], steps);
    };
    const c = data.counts, more = data.items.length === 30;
    return [
      tiles(['No ar', count(c.live), c.waiting > 0 && number(c.waiting) + ' esperando a IA'], ['Fora do ar', count(c.out), 'Pela IA ou pelo painel'], ['Barrados', count(c.blocked), 'Pelo filtro, em 30 dias'], ['Apagados', count(c.deleted), 'Por quem escreveu, em 30 dias']),
      el('div', { class: 'filters' }, choose(HISTORY_KINDS, 'kind'), choose(STATES, 'state')),
      el('div', { class: 'panels' }, wide(el('section', { class: 'panel' }, data.items.length ? data.items.map(line) : empty(state.page ? 'Não há mais nada.' : 'Nada por aqui ainda.')))),
      (state.page > 0 || more) && el('div', { class: 'act' }, state.page > 0 && el('button', { onclick: go({ page: state.page - 1 }) }, 'Mais novos'), more && el('button', { onclick: go({ page: state.page + 1 }) }, 'Mais antigos')),
    ];
  }

  const thisMonth = () => state.month || today().slice(0, 7);
  const TABS = {
    metrics: { name: 'Métricas', load: () => ask('metrics'), page: metricsPage, days: true, environment: true },
    reports: { name: 'Comunidade', slot: () => (state.part === 'history' ? ['history', state.kind, state.state, state.page].join() : 'reports'),
      load: () => (state.part === 'history' ? ask('history', { kind: state.kind, state: state.state, page: state.page }) : ask('reports')), page: (data) => (data.counts ? historyPage(data) : reportsPage(data)) },
    sales: { name: 'Faturamento', slot: () => 'sales-' + state.environment + (state.environment === 'real' ? thisMonth() : ''),
      load: async () => {
        if (state.environment === 'teste') return { sales: await ask('sales', { test: true }) };
        const month = thisMonth();
        const [sales, money, credits, ai] = await Promise.all([ask('sales'), ask('money', { month }), ask('ai-cost', { month }), ask('ai')]);
        return { sales, money, credits, ai };
      }, page: moneyPage, environment: true, owner: true },
    tiktok: { name: 'TikTok', load: async () => ({}), page: () => [empty('As contas do TikTok ainda não estão ligadas ao painel.')] },
  };
  const bar = () => {
    const waiting = state.kept.reports?.data?.waiting;
    return el('div', { class: 'wrap bar' }, brand(),
      el('nav', { 'aria-label': 'Partes do painel', 'data-slide': 'tabs' }, Object.entries(TABS).filter(([, t]) => !t.owner || role === 'dono').map(([id, t]) => el('button', { 'data-name': id, 'aria-current': id === state.tab && 'page', onclick: () => { state.tab = id; draw(); } }, t.name, id === 'reports' && waiting > 0 && el('b', {}, number(waiting))))),
      el('button', { class: 'plain', onclick: leave }, 'Sair'));
  };
  // The shape of what is coming.
  const bones = () => {
    const bone = (kind) => el('i', { class: 'bone ' + kind });
    return [el('div', { class: 'tiles wait', 'aria-hidden': 'true' }, [1, 2, 3, 4].map(() => el('div', {}, bone('line'), bone('big')))), el('div', { class: 'panel wait', 'aria-hidden': 'true' }, bone('line'), bone('box'))];
  };
  // What is on the screen now: the part, the page of it and where it is drawn.
  let drawn = {};
  /** `from` is the side from where a new page comes. */
  async function draw(from) {
    const mine = ++turn, tab = TABS[state.tab], slot = tab.slot ? tab.slot() : state.tab;
    remember();
    // The same part keeps what it shows until the new one is ready.
    const same = drawn.tab === state.tab && drawn.content.isConnected, content = same ? drawn.content : el('div', { class: 'content' });
    const first = !root.querySelector('.bar'), focused = document.activeElement?.closest('[data-slide]')?.dataset.slide;
    if (!same) drawn = { tab: state.tab, content };
    show(bar(),
    el('main', { class: 'wrap' }, el('h1', {}, tab.name),
      (tab.environment || tab.days) ? el('div', { class: 'filters' }, tab.environment && pick('environment', ENVIRONMENTS, state.environment, (v) => { state.environment = v; draw(); }),
        tab.days && pick('days', [[7, '7 dias'], [30, '30 dias'], [90, '90 dias']], state.days, (v) => { state.days = v; draw(); })) : state.tab === 'reports' ? el('div', { class: 'filters' }, pick('part', PARTS, state.part, (v) => { state.part = v; state.page = 0; draw(); })) : el('div', { class: 'gap' }), content));
    slide(root);
    if (focused) root.querySelector(`[data-slide="${focused}"] :is([aria-pressed=true],[aria-current])`)?.focus({ preventScroll: true });
    if (first) rise(root.querySelector('.bar'), 0, 'translateY(-8px)');
    if (!same) { window.scrollTo({ top: 0, behavior: 'instant' }); rise(root.querySelector('h1'), 0, 'translateY(6px)'); }
    const put = (...nodes) => { content.inert = false; content.removeAttribute('aria-busy'); content.replaceChildren(...nodes); };
    try {
      // Kept for 5 minutes, only in the memory of this page.
      let kept = state.kept[slot];
      if (!kept || Date.now() - kept.at > 300000) {
        if (drawn.slot === undefined) content.replaceChildren(...bones());
        content.inert = true;
        content.setAttribute('aria-busy', 'true');
        kept = { at: Date.now(), data: await tab.load() };
        state.kept[slot] = kept;
        if (mine === turn && slot === 'reports') root.querySelector('.bar').replaceWith(bar()), slide(root);
      }
      if (mine !== turn) return;
      const before = drawn.slot === slot && places(content), alike = drawn.slot !== undefined;
      put(...tab.page(kept.data).filter(Boolean));
      drawn.slot = slot;
      slide(content);
      run(content);
      if (before) shift(content, before); else enter(content, from || (alike ? 'translateY(6px)' : undefined), alike ? .4 : 0);
    } catch (e) {
      if (mine !== turn) return;
      if (e instanceof Refused) return refused(e);
      drawn.slot = undefined;
      put(el('p', {}, 'Esta parte não abriu.'), el('button', { class: 'plain', onclick: () => draw() }, 'Tentar de novo'));
    }
  }
  // How many reports wait, for the number beside the name of the part.
  function waitingNow() {
    ask('reports').then((data) => { state.kept.reports = { at: Date.now(), data }; const old = root.querySelector('.bar'), had = old?.querySelector('nav b');
      if (!old) return;
      const now = bar(), badge = now.querySelector('nav b');
      if (had?.textContent === badge?.textContent) return;
      old.replaceWith(now);
      slide(root);
      if (badge) move(badge, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], 360); }).catch(() => {});
  }
  function open(as) {
    role = as;
    state.kept = {};
    goBack();
    let request = null;
    try { request = JSON.parse(sessionStorage.getItem(ASKING)); } catch { /* Not a request. */ }
    if (request && Date.now() - request.at < 900000) { wake(); return consent(request); }
    sessionStorage.removeItem(ASKING);
    draw();
    waitingNow();
    wake();
  }
  // Half an hour without touching anything closes it.
  const wake = () => { clearTimeout(idle); if (role) idle = setTimeout(leave, 1800000); };
  for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, wake);
  start();
})();
