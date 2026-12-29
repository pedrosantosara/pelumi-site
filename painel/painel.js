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
  const plural = (n, one, many) => number(n) + ' ' + (n === 1 ? one : many);
  const brand = () => el('div', { class: 'brand' }, el('img', { src: '../assets/bloom.svg', alt: '', width: 32, height: 32 }), 'Pelumi');

  const gate = (...children) => show(el('div', { class: 'gate' }, el('div', {}, brand(), ...children)));
  const { url, key } = window.PAINEL;
  if (!key) return gate(el('h1', {}, 'Painel'), el('p', {}, 'O painel ainda não foi ligado.'));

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
    Object.assign(state, { tab: 'metrics', part: 'reports', kind: null, state: null, page: 0, kept: {} });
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
        said.replaceChildren(wrong({ wrong: 'Código errado, vencido ou já usado. Digite o próximo que aparecer no aplicativo.', wait: 'Muitas tentativas. Espere 1 hora e tente de novo.' }[error.message] || 'O painel não respondeu. Tente de novo.'));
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
  function bars(items) {
    const max = Math.max(1, ...items.map((i) => i.value));
    return el('ul', { class: 'rows' }, items.map((i) => {
      const bar = el('i', {});
      if (!i.value) bar.style.minWidth = 0;
      bar.style.width = (100 * i.value) / max + '%';
      return el('li', {}, el('span', {}, i.name), bar, el('span', {}, el('b', {}, number(i.value)), i.note && el('em', {}, i.note)));
    }));
  }
  const table = (heads, lines) => el('details', {}, el('summary', {}, 'Ver em tabela'), el('div', { class: 'scroll' }, el('table', {},
    el('thead', {}, el('tr', {}, heads.map((h) => el('th', { scope: 'col' }, h)))), el('tbody', {}, lines.map((l) => el('tr', {}, l.map((c) => el('td', {}, c))))))));
  const panel = (title, ...children) => el('section', { class: 'panel' }, el('h2', {}, title), ...children);
  const wide = (node) => (node.classList.add('wide'), node);
  const tiles = (...items) => el('div', { class: 'tiles' }, items.map(([name, value, note]) => el('div', {}, el('span', {}, name), el('strong', {}, value), note && el('small', {}, note))));
  const pick = (options, current, change) => el('div', { class: 'pick' }, options.map(([value, name]) => el('button', { 'aria-pressed': String(value === current), onclick: () => value !== current && change(value) }, name)));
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
  const state = { tab: 'metrics', environment: 'real', days: 30, part: 'reports', kind: null, state: null, page: 0, kept: {} };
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
  }
  let role, turn = 0, idle;

  function metricsPage(data) {
    if (!data.ready) return [empty('Falta ligar o PostHog ao painel.')];
    const mine = (r) => r.ambiente === state.environment && (r.dias === undefined || r.dias === state.days);
    const t = data.totals.find(mine);
    if (!t) return [empty(state.environment === 'real' ? 'O app das lojas ainda não mandou dados neste período.' : 'Nenhum teste neste período.')];
    const usage = (kind) => data.usage.filter((r) => mine(r) && r.tipo === kind);
    const share = (n, of) => (of ? Math.round((100 * n) / of) + '%' : 'Sem dados');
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
      tiles(['Aparelhos que usaram', number(t.ativos)], ['Compraram', number(t.compraram), plural(t.comecaram, 'começou', 'começaram') + ' as perguntas'],
        ['Voltaram no dia seguinte', share(t.voltaram_dia1, t.base_dia1), t.base_dia1 ? `${number(t.voltaram_dia1)} de ${number(t.base_dia1)}` : 'Aparece 2 dias depois do primeiro uso'],
        ['Voltaram no sétimo dia', share(t.voltaram_dia7, t.base_dia7), t.base_dia7 ? `${number(t.voltaram_dia7)} de ${number(t.base_dia7)}` : 'Aparece 8 dias depois do primeiro uso']),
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

  function salesPage(data) {
    if (!data.events) return [empty(state.environment === 'real' ? 'Ainda não houve nenhuma venda. A primeira aparece aqui sozinha.' : 'Nenhuma compra de teste chegou ainda.')];
    // Each currency by itself: adding them up would need a rate that nobody was paid.
    const currencies = [...new Set(data.months.map((m) => m.currency))].sort((a, b) => (b === 'BRL') - (a === 'BRL') || a.localeCompare(b)), now = today().slice(0, 7);
    const span = Array.from({ length: 12 }, (_, i) => { const d = new Date(now + '-15T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - 11 + i); return d.toISOString().slice(0, 7); });
    const plan = (id) => (/year|annual|anual/.test(id || '') ? 'Anual' : /month|mensal/.test(id || '') ? 'Mensal' : id || 'Sem nome') + (/_b_/.test(id || '') ? ' (preço B)' : '');
    return [
      data.without_value > 0 && wrong(plural(data.without_value, 'evento chegou', 'eventos chegaram') + ' sem valor. O total está menor que o real: confira na loja.'),
      tiles(['Assinantes pagando', number(data.paying)], ['Nos dias grátis', number(data.trying)], ['Já cancelaram', number(data.leaving), 'Ainda têm acesso até vencer'], ['Último aviso da loja', day(new Date(data.last).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })), moment(data.last).split(', ').pop()]),
      el('div', { class: 'panels' }, currencies.map((currency) => {
        const mine = data.months.filter((m) => m.currency === currency), by = new Map(mine.map((m) => [m.month.slice(0, 7), m]));
        const whole = (n) => Number(n).toLocaleString('pt-BR', { style: 'currency', currency, maximumFractionDigits: n % 1 ? 2 : 0 });
        const month = (iso, options = { month: 'long', year: 'numeric' }) => day(iso + '-15', options);
        const at = by.get(now) || { sold: 0, refunded: 0, left: 0, payments: 0 };
        return wide(panel(`Vendas por mês${currencies.length > 1 ? ' em ' + currency : ''}`,
          el('p', {}, `Neste mês: ${money(at.sold, currency)} em ${plural(at.payments, 'pagamento', 'pagamentos')}. Depois da loja, dos impostos e dos reembolsos, ficam ${money(at.left || 0, currency)}.`),
          columns(span.map((iso) => { const m = by.get(iso) || { sold: 0, refunded: 0, left: 0, payments: 0 }; return { title: month(iso), tick: month(iso, { month: 'short' }), value: m.sold, lines: [money(m.sold, currency) + ' vendidos', money(m.left || 0, currency) + ' líquidos', money(m.refunded, currency) + ' devolvidos'] }; }), whole),
          table(['Mês', 'Vendido', 'Devolvido', 'Líquido', 'Pagamentos'], [...mine].reverse().map((m) => [month(m.month.slice(0, 7)), money(m.sold, currency), money(m.refunded, currency), m.left == null ? 'Sem dados' : money(m.left, currency), number(m.payments)]))));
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
      const decide = async (choice, buttons) => {
        buttons.forEach((b) => (b.disabled = true));
        try { await ask('decide', { kind: r.kind, target: r.target, choice }); state.kept = {}; draw(); if (state.part === 'history') count(); }
        catch (e) { if (e instanceof Refused) return refused(e); buttons.forEach((b) => (b.disabled = false)); said.replaceChildren(wrong(e.message === 'gone' ? 'Isto já foi apagado por quem escreveu.' : 'Não deu certo. Tente de novo.')); }
      };
      const act = el('div', { class: 'act' }), remove = () => el('button', { class: r.waiting && 'stop', onclick: () => {
        // The second touch is the one that counts.
        act.replaceChildren(el('button', { class: 'stop', onclick: () => decide('remove', [...act.children]) }, 'Sim, tirar do ar'), el('button', { onclick: usual }, 'Voltar'));
      } }, 'Tirar do ar');
      const keep = (name) => el('button', { onclick: () => decide('keep', [...act.children]) }, name);
      const usual = () => act.replaceChildren(...(r.visible ? [r.waiting && keep('Manter no ar'), remove()] : [keep('Devolver ao ar'), r.waiting && el('button', { onclick: () => decide('remove', [...act.children]) }, 'Deixar fora do ar')]).filter(Boolean));
      usual();
      if (r.photos > 0) photos.append(el('button', { class: 'plain', onclick: async (e) => {
        e.target.disabled = true;
        try {
          const all = [];
          for (let slot = 0; slot < Math.min(3, r.photos); slot++) all.push((await ask('photo', { kind: r.kind, target: r.target, slot })).photo);
          photos.replaceChildren(...all.map((p) => el('img', { src: 'data:image/jpeg;base64,' + p, alt: 'Foto da publicação' })));
        } catch (e2) { if (e2 instanceof Refused) return refused(e2); e.target.disabled = false; said.replaceChildren(wrong('As fotos não abriram. Tente de novo.')); }
      } }, r.photos === 1 ? 'Ver a foto' : `Ver as ${r.photos} fotos`));
      return el('article', { class: 'report' }, el('header', {}, el('b', {}, `${KINDS[r.kind]} de ${r.name || 'alguém sem nome'}`),
        el('span', {}, status.filter(Boolean).join(' · '))),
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
    const choose = (options, name) => pick(options, state[name], (v) => go({ [name]: v })());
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
      tiles(['No ar', number(c.live), c.waiting > 0 && number(c.waiting) + ' esperando a IA'], ['Fora do ar', number(c.out), 'Pela IA ou pelo painel'], ['Barrados', number(c.blocked), 'Pelo filtro, em 30 dias'], ['Apagados', number(c.deleted), 'Por quem escreveu, em 30 dias']),
      el('div', { class: 'filters' }, choose(HISTORY_KINDS, 'kind'), choose(STATES, 'state')),
      el('div', { class: 'panels' }, wide(el('section', { class: 'panel' }, data.items.length ? data.items.map(line) : empty(state.page ? 'Não há mais nada.' : 'Nada por aqui ainda.')))),
      (state.page > 0 || more) && el('div', { class: 'act' }, state.page > 0 && el('button', { onclick: go({ page: state.page - 1 }) }, 'Mais novos'), more && el('button', { onclick: go({ page: state.page + 1 }) }, 'Mais antigos')),
    ];
  }

  const TABS = {
    metrics: { name: 'Métricas', load: () => ask('metrics'), page: metricsPage, days: true, environment: true },
    reports: { name: 'Comunidade', slot: () => (state.part === 'history' ? ['history', state.kind, state.state, state.page].join() : 'reports'),
      load: () => (state.part === 'history' ? ask('history', { kind: state.kind, state: state.state, page: state.page }) : ask('reports')), page: (data) => (data.counts ? historyPage(data) : reportsPage(data)) },
    sales: { name: 'Faturamento', slot: () => 'sales-' + state.environment, load: () => ask('sales', { test: state.environment === 'teste' }), page: salesPage, environment: true, owner: true },
    tiktok: { name: 'TikTok', load: async () => ({}), page: () => [empty('As contas do TikTok ainda não estão ligadas ao painel.')] },
  };
  async function draw() {
    const mine = ++turn, tab = TABS[state.tab], slot = tab.slot ? tab.slot() : state.tab;
    remember();
    const content = el('div', {});
    const waiting = state.kept.reports?.data.waiting;
    show(el('div', { class: 'wrap bar' }, brand(),
      el('nav', { 'aria-label': 'Partes do painel' }, Object.entries(TABS).filter(([, t]) => !t.owner || role === 'dono').map(([id, t]) => el('button', { 'aria-current': id === state.tab && 'page', onclick: () => { state.tab = id; draw(); } }, t.name, id === 'reports' && waiting > 0 && el('b', {}, number(waiting))))),
      el('button', { class: 'plain', onclick: leave }, 'Sair')),
    el('main', { class: 'wrap' }, el('h1', {}, tab.name),
      (tab.environment || tab.days) ? el('div', { class: 'filters' }, tab.environment && pick(ENVIRONMENTS, state.environment, (v) => { state.environment = v; draw(); }),
        tab.days && pick([[7, '7 dias'], [30, '30 dias'], [90, '90 dias']], state.days, (v) => { state.days = v; draw(); }))  : state.tab === 'reports' ? el('div', { class: 'filters' }, pick(PARTS, state.part, (v) => { state.part = v; state.page = 0; draw(); })) : el('div', { class: 'gap' }), content));
    try {
      // Kept for 5 minutes, only in the memory of this page.
      let kept = state.kept[slot];
      if (!kept || Date.now() - kept.at > 300000) {
        content.replaceChildren(el('div', { class: 'wait' }), el('div', { class: 'wait' }));
        kept = { at: Date.now(), data: await tab.load() };
        state.kept[slot] = kept;
        if (mine === turn && slot === 'reports') return draw();
      }
      if (mine === turn) content.replaceChildren(...tab.page(kept.data).filter(Boolean));
    } catch (e) {
      if (mine !== turn) return;
      if (e instanceof Refused) return refused(e);
      content.replaceChildren(el('p', {}, 'Esta parte não abriu.'), el('button', { class: 'plain', onclick: draw }, 'Tentar de novo'));
    }
  }
  // How many reports wait, for the number beside the name of the part.
  function count() {
    ask('reports').then((data) => { state.kept.reports = { at: Date.now(), data }; if (data.waiting && (state.tab !== 'reports' || state.part !== 'reports')) draw(); }).catch(() => {});
  }
  function open(as) {
    role = as;
    state.kept = {};
    goBack();
    draw();
    count();
    wake();
  }
  // Half an hour without touching anything closes it.
  const wake = () => { clearTimeout(idle); if (role) idle = setTimeout(leave, 1800000); };
  for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, wake);
  start();
})();
