// Círculo (iPhone) — interface. A lógica está em nucleo.js (N). Tudo fica no telemóvel (IndexedDB); nada é enviado para servidores.
'use strict';
const VERSAO = 1;
const $ = s => document.querySelector(s);
const PAGINA = location.origin + location.pathname;

// ------------------------------------------------------------------ HTML seguro: h`...${valor}` escapa tudo o que não for HTML já feito.
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = v => v instanceof Html ? v.s : Array.isArray(v) ? v.map(val).join('') : v === false || v === null || v === undefined ? '' : esc(v);
const h = (t, ...v) => new Html(t.reduce((a, s, i) => a + val(v[i - 1]) + s));
const ic = n => new Html(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONES[n]}"/></svg>`);

// ------------------------------------------------------------------ Dados
let D = null, FOTOS = {}, bd = null;
function abrirBd() {
  return new Promise((ok, mal) => {
    const r = indexedDB.open('circulo', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
  });
}
const pedido = r => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const ler = k => pedido(bd.transaction('kv').objectStore('kv').get(k));
async function gravar(fotos) {
  try {
    const t = bd.transaction('kv', 'readwrite'), s = t.objectStore('kv');
    s.put(D, 'dados');
    if (fotos) s.put(FOTOS, 'fotos');
    await new Promise((ok, mal) => { t.oncomplete = ok; t.onerror = t.onabort = () => mal(t.error); });
    return true;
  } catch (e) { avisar('Não foi possível guardar. Exporte uma cópia nas Definições.'); return false; }
}

// ------------------------------------------------------------------ Navegação: separadores + pilha de ecrãs (com o histórico, para o gesto de voltar)
let tab = 'hoje', pilha = [], dlg = null, filtro = 0, ordem = 0, procura = '', tipoModelo = 0, naoInstalar = false, posTab = {};
const topoE = () => pilha[pilha.length - 1];
function abrir(e, id, extra) {
  const de = topoE();
  if (de) de.y = scrollY; else posTab[tab] = scrollY;
  pilha.push({ e, id, f: {}, ...extra });
  history.pushState({ n: pilha.length }, '');
  const x = topoE();
  if (PREPARA[e]) PREPARA[e](x);
  desenhar(); scrollTo(0, 0);
}
const voltar = () => history.back();
addEventListener('popstate', ev => {
  fecharDlg();
  const n = ev.state && ev.state.n || 0;
  if (n < pilha.length) pilha.length = n;
  desenhar(); scrollTo(0, (topoE() ? topoE().y : posTab[tab]) || 0);
});
function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('on'), 2600); }

function tema() {
  const t = D ? D.prefs.theme : 0, escuro = t === 2 || (t === 0 && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.tema = escuro ? 'escuro' : 'claro';
  const hero = !pilha.length && tab === 'hoje';
  $('meta[name=theme-color]').content = escuro ? (hero ? '#7A3420' : '#1C1411') : (hero ? '#FF9A76' : '#FFF8F0');
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema);

const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

function desenhar() {
  tema();
  const app = $('#app');
  if (IOS && !instalada() && !naoInstalar) { app.className = ''; app.innerHTML = ecraInstalar(); return; }
  const x = topoE();
  if (x && x.id && ['pessoa', 'parabens'].includes(x.e) && !N.acha(D, 'people', x.id)) { voltar(); return; }
  app.className = x ? '' : 'tabs';
  app.innerHTML = x ? ECRAS[x.e](x) : TABS[tab]() + navegacao();
}
const barra = (t, ...a) => h`<header class="topo volta"><button class="ib" data-a="voltar" aria-label="Voltar">${ic('back')}</button><h1>${t}</h1>${a}</header>`;
const barraTab = t => h`<header class="topo"><h1>${t}</h1>${botoesTopo()}</header>`;
const botoesTopo = () => h`<button class="ib" data-a="abrir" data-v="resumo" aria-label="Resumo mensal">${ic('chart')}</button><button class="ib" data-a="abrir" data-v="definicoes" aria-label="Definições">${ic('settings')}</button>`;
const TABN = [['hoje', 'Hoje', 'home'], ['pessoas', 'Pessoas', 'people'], ['lembretes', 'Lembretes', 'notif'], ['modelos', 'Modelos', 'message']];
function navegacao() {
  const fab = { pessoas: ['editar', 'Nova pessoa'], lembretes: ['lembrete', 'Novo lembrete'], modelos: ['', 'Novo modelo'] }[tab];
  return h`${fab && h`<button class="fab" data-a="${fab[0] ? 'abrir' : 'modelo'}" data-v="${fab[0]}" aria-label="${fab[1]}">${ic('add')}</button>`}
    <nav aria-label="Separadores"><div>${TABN.map(([id, n, i]) => h`<button data-a="tab" data-v="${id}" class="${id === tab ? 'on' : ''}" ${id === tab ? h`aria-current="page"` : ''}><span>${ic(i)}</span>${n}</button>`)}</div></nav>`;
}

// ------------------------------------------------------------------ Peças
const urlFoto = f => f && Object.hasOwn(FOTOS, f) ? 'data:image/jpeg;base64,' + FOTOS[f] : '';
function cara(p, tam, s = 0) {
  const u = urlFoto(p.photo);
  return h`<span class="cara s${s}" style="width:${tam}px;height:${tam}px">${u ? h`<img src="${u}" alt="">`
    : h`<span style="background:${N.css(N.corDe(D, p.id))};font-size:${Math.round(tam * 0.36)}px">${N.iniciais(p)}</span>`}</span>`;
}
const etq = (t, c = '') => h`<span class="etq ${c}">${t}</span>`;
/** Escolha por chips: guarda em f[campo] do ecrã ou do diálogo. */
const chips = (campo, valores, nomes, atual, cls = '') => h`<div class="chips ${cls}">${valores.map((v, i) => h`<button type="button" class="chip ${v === atual ? 'on' : ''}" aria-pressed="${v === atual}" data-a="chip" data-k="${campo}" data-v="${v}">${nomes[i]}</button>`)}</div>`;
const campo = (k, v, ph, extra = '') => h`<input data-k="${k}" value="${v}" placeholder="${ph}" aria-label="${ph}" ${extra}>`;
const area = (k, v, ph) => h`<textarea data-k="${k}" placeholder="${ph}" aria-label="${ph}">${v}</textarea>`;
const visto = (k, on, t) => h`<label class="ver"><span>${t}</span><input type="checkbox" data-k="${k}" ${on ? 'checked' : ''}></label>`;
const opt = (t, s, a, v) => a ? h`<button class="opt" data-a="${a}" data-v="${v}"><b>${t}</b>${s && h`<small>${s}</small>`}</button>` : h`<div class="opt"><b>${t}</b>${s && h`<small>${s}</small>`}</div>`;
const maius = s => s[0].toUpperCase() + s.slice(1);
const pl = (n, um, mais) => n + ' ' + (n === 1 ? um : mais);

/** Meio do botão direto: o último usado, senão WhatsApp, email ou partilha. */
function meioRapido(p) {
  if (N.digitos(p.phone)) return p.last_medium === N.CALL || p.last_medium === N.SMS ? p.last_medium : N.WHATSAPP;
  return p.email.trim() ? N.EMAIL : N.OUTRO;
}
const icMeio = m => ic({ [N.CALL]: 'phone', [N.EMAIL]: 'mail', [N.OUTRO]: 'share', [N.SMS]: 'send' }[m] || 'chat');
function cartaoPessoa(p, sub, e) {
  const m = meioRapido(p);
  return h`<div class="item"><button class="abre" data-a="abrir" data-v="pessoa" data-id="${p.id}">${cara(p, 52, N.saude(p, N.diaMs(Date.now())))}<span><b>${p.name}</b><small>${sub}</small></span></button>
    ${e}<button class="ra" data-a="contactar" data-id="${p.id}" data-v="${m}" aria-label="Contactar ${N.primeiro(p)}">${icMeio(m)}</button></div>`;
}
const linhaPessoa = (p, sub, s = 0) => h`<div class="linha"><button class="abre" data-a="abrir" data-v="pessoa" data-id="${p.id}">${cara(p, 46, s)}<span><b>${p.name}</b>${sub && h`<small>${sub}</small>`}</span></button></div>`;
const subUltimo = (p, hoje, nada) => p.last_at > 0 ? maius(N.ha(hoje - N.diaMs(p.last_at))) + (p.last_medium >= 0 ? ' · ' + N.MEIOS[p.last_medium] : '') : nada;
function cartaoLembrete(r, cls = 'item') {
  const p = N.acha(D, 'people', r.person), agora = Date.now();
  const t = r.kind === N.KEEP ? 'Falar com ' + p.name : N.gerido(r) ? r.text : N.primeiro(p) + ' · ' + r.text;
  const s = N.quando(r.due_at, agora) + (r.kind === N.REPEAT ? ' · ' + N.repete(r) : '') + (r.kind === N.BIRTHDAY && r.offset_days > 0 ? ` · ${pl(r.offset_days, 'dia', 'dias')} antes` : '');
  return h`<div class="${cls}"><button class="abre lem" data-a="abrir" data-v="lembrete" data-id="${r.id}">${cara(p, cls === 'item' ? 52 : 46)}<span><b>${t}</b><small>${s}</small></span></button>
    ${r.due_at <= agora && etq('Atrasado', 'vm')}<button class="ra" data-a="feito" data-id="${r.id}" aria-label="Feito: ${t}">${ic('check')}</button></div>`;
}

// ------------------------------------------------------------------ Instalar no iPhone
const ecraInstalar = () => h`<div class="cartao centro" style="margin-top:calc(40px + var(--cima))"><div class="logo" style="width:84px;height:84px;margin:8px auto 14px;box-shadow:0 0 0 14px var(--hero);"></div>
  <h1 style="font-size:26px;font-weight:800;margin-top:28px">Instalar o Círculo</h1>
  <p class="d" style="margin-top:6px">Para funcionar como uma app, sem internet e com os dados bem guardados, junte-o ao ecrã principal:</p>
  <ol class="passos"><li>Abra esta página no <b>Safari</b>.</li><li>Toque em <b>Partilhar</b> (o quadrado com a seta para cima; em iPhones recentes pode estar dentro do botão <b>⋯</b>).</li>
  <li>Escolha <b>Adicionar ao ecrã principal</b> e depois <b>Adicionar</b>.</li><li>Abra o Círculo pelo novo ícone.</li></ol>
  <p class="dica">O que escrever aqui no navegador não passa para a app instalada.</p>
  <button class="bt" data-a="sem-instalar">Continuar no navegador</button></div>`.s;

// ------------------------------------------------------------------ Separadores
const TABS = {
  hoje() {
    const agora = Date.now(), hoje = N.diaMs(agora), g = N.meta(D, agora), hora = new Date().getHours();
    const fr = g.meta ? Math.min(1, g.feitas / g.meta) : 0, C = 2 * Math.PI * 33;
    const nota = g.meta > 0 && (g.feitas >= g.meta ? 'Meta da semana cumprida!' : g.serie > 0 && pl(g.serie, 'semana seguida', 'semanas seguidas') + ' com a meta cumprida');
    const topo = h`<header class="hero"><div class="l1"><span class="logo"></span><b>Círculo</b>${botoesTopo()}</div><div class="l2"><div>
      <span class="ola">${hora < 13 ? 'Bom dia!' : hora < 20 ? 'Boa tarde!' : 'Boa noite!'}</span>
      <h2>${g.feitas ? `Já falou com ${pl(g.feitas, 'pessoa', 'pessoas')} esta semana` : 'Com quem vai falar hoje?'}</h2>${nota && h`<small>${nota}</small>`}</div>
      ${g.meta > 0 && h`<svg class="anel" viewBox="0 0 78 78" role="img" aria-label="${g.feitas} de ${g.meta}"><g fill="none" stroke-width="9"><circle cx="39" cy="39" r="33" stroke="var(--heroTrack)"/>
        ${fr > 0 && h`<circle cx="39" cy="39" r="33" stroke="var(--heroRing)" stroke-linecap="round" stroke-dasharray="${C * fr} ${C}" transform="rotate(-90 39 39)"/>`}</g><text x="39" y="40">${g.feitas}/${g.meta}</text></svg>`}</div></header>`;
    if (!D.t.people.length) return h`${topo}<h2 class="t">Comece pelo seu círculo</h2><div class="cartao"><p class="d">Junte as pessoas que lhe importam, defina de quanto em quanto tempo quer falar com cada uma e a app ajuda a não deixar passar o tempo nem os aniversários.</p>
      <button class="bt e" data-a="abrir" data-v="editar">Adicionar uma pessoa</button><button class="bt" data-a="abrir" data-v="importar">Importar dos contactos</button>
      <button class="bt" data-a="restaurar">Restaurar uma cópia</button></div>`;
    const sug = N.sugestoes(D, agora), fim = N.em(hoje + 1, 0), pend = N.lembretes(D).filter(r => r.due_at < fim), anos = N.aniversarios(D, 30, agora).slice(0, 5);
    const cal = N.porCalendario(D, agora).length, semCopia = agora - (D.prefs.last_export || Math.min(...D.t.people.map(p => p.created))) > 30 * N.DIA;
    return h`${topo}<h2 class="t">Sugestões para hoje</h2>
      ${sug.length ? sug.map(p => cartaoPessoa(p, subUltimo(p, hoje, 'Ainda sem contactos'))) : h`<div class="item"><span class="d">Está tudo em dia. Ninguém à espera de notícias.</span></div>`}
      ${pend.length > 0 && h`<h2 class="t">Por fazer hoje</h2>${pend.map(r => cartaoLembrete(r))}`}
      ${anos.length > 0 && h`<h2 class="t">Aniversários</h2>${anos.map(p => cartaoAnos(p, hoje))}`}
      ${(cal > 0 || semCopia) && h`<h2 class="t">Atenção</h2>`}
      ${cal > 0 && cartaoCalendario(cal)}
      ${semCopia && h`<div class="cartao"><h3>${ic('cloud')}Guarde uma cópia</h3><p class="d">Os dados só existem neste telemóvel. Exporte uma cópia de vez em quando para não os perder.</p><button class="bt" data-a="exportar">Exportar cópia</button></div>`}`;
  },
  pessoas() {
    const gs = N.grupos(D);
    if (filtro && !gs.some(g => g.id === filtro)) filtro = 0;
    return h`${barraTab('Pessoas')}<div style="padding:4px 14px 0"><input type="search" id="procura" value="${procura}" placeholder="Procurar por nome, notas ou telefone…" aria-label="Procurar" autocomplete="off"></div>
      <div class="chips rola"><button class="chip ${filtro ? '' : 'on'}" data-a="filtro" data-v="0">Todos</button>${gs.map(g => h`<button class="chip ${filtro === g.id ? 'on' : ''}" data-a="filtro" data-v="${g.id}"><i style="background:${N.css(g.color)}"></i>${g.name}</button>`)}
      <button class="chip" data-a="ordem">↓ ${ordem ? 'Nome' : 'Tempo sem contacto'}</button></div><div id="lista">${listaPessoas()}</div>`;
  },
  lembretes() {
    const agora = Date.now(), hoje = N.diaMs(agora), l = N.lembretes(D), a = N.em(hoje + 1, 0), b = N.em(hoje + 8, 0), cal = N.porCalendario(D, agora).length;
    const sec = (t, rs) => rs.length > 0 && h`<h2 class="t">${t} (${rs.length})</h2>${rs.map(r => cartaoLembrete(r))}`;
    return h`${barraTab('Lembretes')}${cal > 0 && cartaoCalendario(cal)}
      ${!l.length && h`<h2 class="t">Sem lembretes</h2><div class="cartao d">Os lembretes de aniversário e de manter contacto aparecem aqui automaticamente. Também pode criar os seus: "comprar prenda", "agendar jantar", "devolver o livro"…</div>`}
      ${sec('Em atraso e hoje', l.filter(r => r.due_at < a))}${sec('Próximos 7 dias', l.filter(r => r.due_at >= a && r.due_at < b))}${sec('Mais tarde', l.filter(r => r.due_at >= b))}`;
  },
  modelos() {
    return h`${barraTab('Modelos')}<div class="chips rola">${N.TIPOS.map((t, i) => h`<button class="chip ${i === tipoModelo ? 'on' : ''}" data-a="tipo-modelo" data-v="${i}">${t}</button>`)}</div>
      ${[0, 1].map(s => { const l = D.t.templates.filter(t => t.type === tipoModelo && t.size === s); return h`<div class="cartao"><h3>Mensagens ${N.TAMANHOS[s].toLowerCase()}s</h3>
        ${l.length ? l.map(t => h`<button class="modelo" data-a="modelo" data-id="${t.id}">${t.text}</button>`) : h`<p class="d">Nenhum modelo. Toque em + para criar.</p>`}</div>`; })}
      <p class="dica fora">Variáveis: {nome} (nome completo), {primeiro_nome} (como lhe chama, ou o primeiro nome) e {idade}. Toque num modelo para o editar ou apagar.</p>`;
  },
};
const cartaoCalendario = n => h`<div class="cartao aviso"><h3>${ic('calendar')}${pl(n, 'aviso', 'avisos')} por pôr no Calendário</h3><p class="d">No iPhone, é o Calendário que o avisa com o Círculo fechado.</p>
  <button class="bt e" data-a="calendario">Pôr no Calendário</button></div>`;
function cartaoAnos(p, hoje) {
  const dia = N.proximosAnos(p, hoje), d = dia - hoje, i = N.idadeEm(p, dia), n = N.primeiro(p);
  const t = d === 0 ? `Hoje é o aniversário de ${n}${i > 0 ? ` (${i} anos)` : ''}` : `${n} faz ${i > 0 ? i + ' anos' : 'anos'} ${N.daqui(d)}`;
  const id = D.t.gifts.filter(g => g.person === p.id && !g.done).map(g => g.text);
  return h`<div class="cartao aviso"><button class="abre" style="width:100%" data-a="abrir" data-v="pessoa" data-id="${p.id}"><span class="ra" style="background:var(--surface)">${ic('gift')}</span><span><b>${t}</b>
    <small style="color:var(--warn);font-size:14px">${id.length ? (id.length === 1 ? 'Ideia: ' : 'Ideias: ') + id.join(' · ') : `${p.bday} de ${N.MESES[p.bmonth - 1]}` + (p.likes ? ' · Gosta de ' + p.likes : '')}</small></span></button>
    ${d <= 1 && h`<button class="bt e" data-a="abrir" data-v="parabens" data-id="${p.id}">Preparar mensagem de parabéns</button>`}</div>`;
}
function listaPessoas() {
  const hoje = N.diaMs(Date.now()), q = N.dobrar(procura), dig = procura.replace(/\s/g, '');
  let ps = N.pessoas(D).filter(p => (!filtro || N.gruposDe(D, p.id).includes(filtro)) && (!q || N.dobrar(p.name + ' ' + p.nickname).includes(q) || N.dobrar(p.notes).includes(q) || p.phone.replace(/\s/g, '').includes(dig)));
  if (!ordem) ps = ps.sort((a, b) => N.diasSem(b, hoje) - N.diasSem(a, hoje));
  return h`<p class="fora d"><b>${pl(ps.length, 'pessoa', 'pessoas')}</b></p>${ps.map(p => { const s = N.saude(p, hoje); return cartaoPessoa(p, subUltimo(p, hoje, 'Sem contactos registados'), s === 3 ? etq('Em atraso', 'vm') : s === 2 && etq('Em breve', 'am')); })}
    ${!ps.length && h`<div class="cartao"><p class="d">${D.t.people.length ? 'Ninguém corresponde ao filtro.' : 'Ainda não adicionou ninguém.'}</p>${!D.t.people.length && h`<button class="bt" data-a="abrir" data-v="importar">Importar dos contactos</button>`}</div>`}`;
}

// ------------------------------------------------------------------ Ecrãs
const ANTES = [0, 1, 3, 7, 14], ANTES_N = ['Não', '1 dia', '3 dias', '1 semana', '2 semanas'];
const PREPARA = {
  editar(x) {
    const p = x.id && N.acha(D, 'people', x.id);
    x.f = p ? { ...p, grupos: N.gruposDe(D, p.id) } : { ...N.pessoaNova(D.prefs), grupos: [] };
    x.antes = [x.f.bmonth, x.f.bday, x.f.byear].join();
  },
  lembrete(x) {
    const r = x.id && N.acha(D, 'reminders', x.id), t = r ? r.due_at : N.em(N.diaMs(Date.now()) + 1, D.prefs.morning);
    x.f = { ...(r || N.lembreteNovo({ person: x.pessoa || 0 })), dia: N.iso(N.diaMs(t)), hora: N.hm(N.minutos(t)) };
  },
  resumo(x) { const d = new Date(); x.f = { a: d.getFullYear(), m: d.getMonth() + 1 }; },
  definicoes(x) { x.f = D.prefs; },
  importar(x) { x.f = { lista: null, sel: new Set(), q: '' }; },
  parabens(x) {
    const p = N.acha(D, 'people', x.id), hoje = N.diaMs(Date.now());
    x.dia = N.temAnos(p) ? N.proximosAnos(p, hoje - 1) : hoje;
    x.idade = N.idadeEm(p, x.dia);
    x.modelos = N.modelosPara(D, p, 0, x.idade); x.desde = 0;
    const m = x.modelos[0];
    x.f = { texto: m ? N.preencher(m.text, p, x.idade) : '', modelo: m ? m.id : 0 };
    const r = N.lembretes(D).find(l => l.person === p.id && l.kind === N.BIRTHDAY && !l.offset_days && N.diaMs(l.due_at) <= hoje);
    x.lembrete = r ? r.id : 0;
  },
};

const ECRAS = {
  pessoa(x) {
    const p = N.acha(D, 'people', x.id), agora = Date.now(), hoje = N.diaMs(agora), s = N.saude(p, hoje), n = N.primeiro(p);
    const gs = N.gruposDe(D, p.id), falta = N.diaMs(N.prazoContacto(p, 0)) - hoje, na = N.temAnos(p) ? N.proximosAnos(p, hoje) : null;
    const tel = N.digitos(p.phone), ac = (m, t) => h`<button data-a="contactar" data-id="${p.id}" data-v="${m}"><span class="ra">${icMeio(m)}</span>${t}</button>`;
    const temas = temasDe(p), rs = N.lembretes(D).filter(r => r.person === p.id), pr = D.t.gifts.filter(g => g.person === p.id).sort((a, b) => a.done - b.done || b.created - a.created);
    const hist = N.historico(D, p.id);
    return h`${barra(p.name, h`<button class="ib" data-a="abrir" data-v="editar" data-id="${p.id}" aria-label="Editar">${ic('edit')}</button>`, h`<button class="ib" data-a="apagar-pessoa" data-id="${p.id}" aria-label="Apagar">${ic('delete')}</button>`)}
      <div class="cartao centro"><div style="display:grid;justify-items:center;gap:8px">${cara(p, 88, s)}<h2 style="font-size:22px;font-weight:800">${p.name}</h2>
        ${gs.length > 0 && h`<div class="chips" style="justify-content:center">${N.grupos(D).filter(g => gs.includes(g.id)).map(g => h`<span class="chip"><i style="background:${N.css(g.color)}"></i>${g.name}</span>`)}</div>`}
        <span class="d">${p.last_at > 0 ? 'Último contacto ' + N.ha(hoje - N.diaMs(p.last_at)) + (p.last_medium >= 0 ? ' · ' + N.MEIOS[p.last_medium] : '') : 'Ainda sem contactos registados'}</span>
        ${p.every > 0 && h`<span class="etq ${s === 3 ? 'vm' : s === 2 ? 'am' : ''}" style="white-space:normal">${['', 'Em dia', 'Quase na hora', 'Em atraso'][s]} · ${N.nomeFreq(p.every)} · ${falta < 0 ? 'atrasado ' + pl(-falta, 'dia', 'dias') : falta === 0 ? 'falar hoje' : 'próximo ' + N.daqui(falta)}</span>`}</div>
        <div class="acoes">${tel && [ac(N.CALL, 'Ligar'), ac(N.WHATSAPP, 'WhatsApp'), ac(N.SMS, 'SMS')]}${p.email.trim() && ac(N.EMAIL, 'Email')}${ac(N.OUTRO, 'Partilhar')}</div>
        <div class="par" style="margin-top:8px"><button class="bt p" data-a="registar" data-id="${p.id}">Contactei</button><button class="bt" data-a="registar" data-id="${p.id}" data-v="deles">${n} contactou</button></div>
        ${na !== null && na - hoje <= 1 && h`<button class="bt" data-a="abrir" data-v="parabens" data-id="${p.id}">🎂 ${na === hoje ? 'Enviar' : 'Preparar'} mensagem de parabéns</button>`}</div>
      ${temas && h`<div class="cartao"><h3>${ic('chat')}Temas de conversa</h3><div style="white-space:pre-line">${temas}</div></div>`}
      <div class="cartao"><h3>${ic('person')}Detalhes</h3>
        ${na !== null && opt('🎂 ' + N.textoAnos(p), (na === hoje ? 'É hoje!' : na - hoje === 1 ? 'É amanhã' : `Faltam ${na - hoje} dias`) + (N.idadeEm(p, na) > 0 ? ` · faz ${N.idadeEm(p, na)} anos` : ''))}
        ${p.nickname.trim() && opt(p.nickname, 'Como lhe chama (usado nas mensagens)')}${p.phone && opt(p.phone, 'Telefone')}${p.email && opt(p.email, 'Email')}
        ${opt(N.nomeFreq(p.every), 'Frequência de contacto')}${opt((p.tone ? 'Profissional' : 'Pessoal') + ' · mensagens ' + (p.long_msg ? 'longas' : 'curtas'), 'Mensagens sugeridas')}</div>
      <div class="cartao"><h3>${ic('notif')}Lembretes</h3>${rs.length ? rs.map(r => cartaoLembrete(r, 'linha')) : h`<p class="d">Sem lembretes.</p>`}<button class="bt" data-a="abrir" data-v="lembrete" data-p="${p.id}">Novo lembrete</button></div>
      <div class="cartao"><h3>${ic('gift')}Preferências e prendas</h3>${p.likes && opt(p.likes, 'Gosta de')}${p.avoid && opt(p.avoid, 'Evitar')}${(p.likes || p.avoid) && h`<hr>`}<span class="sub">Ideias de prenda</span>
        ${pr.length ? pr.map(g => h`<div class="linha"><label class="ver ${g.done ? 'feita' : ''}" style="flex:1;min-width:0"><input type="checkbox" data-a="prenda" data-id="${g.id}" ${g.done ? 'checked' : ''}><span>${g.text}</span></label>
          <button class="ib" data-a="apagar-prenda" data-id="${g.id}" aria-label="Apagar ${g.text}">${ic('close')}</button></div>`) : h`<p class="d">Vá juntando ideias ao longo do ano.</p>`}
        <div class="linha" style="align-items:flex-start;margin-top:6px">${campo('prenda', x.f.prenda || '', 'Nova ideia de prenda')}<button class="ib" data-a="nova-prenda" data-id="${p.id}" aria-label="Adicionar ideia">${ic('add')}</button></div></div>
      <div class="cartao"><h3>${ic('link')}Ligações</h3>${ligacoes(p).map(([o, r]) => h`<div class="linha"><button class="abre" data-a="abrir" data-v="pessoa" data-id="${o.id}">${cara(o, 46)}<span><b>${o.name}</b><small>${N.RELACOES[r.kind] || 'Outro'}</small></span></button>
        <button class="ib" data-a="desligar" data-id="${p.id}" data-v="${o.id}" aria-label="Remover a ligação com ${o.name}">${ic('close')}</button></div>`)}
        ${!ligacoes(p).length && h`<p class="d">Ex.: cônjuge, filhos, pais, colegas.</p>`}<button class="bt" data-a="ligar" data-id="${p.id}">Adicionar ligação</button></div>
      <div class="cartao"><h3>${ic('history')}Histórico</h3>${hist.length ? hist.map(i => h`<div class="linha"><div class="opt" style="flex:1;min-width:0"><b>${(i.by_me ? '↗ ' : '↙ ') + N.MEIOS[i.medium] + ' · ' + (i.by_me ? 'eu' : n)}</b>
        <small>${N.data(i.at, agora)} (${N.ha(hoje - N.diaMs(i.at))})${i.note && '\n' + i.note}${i.message && '\n✉ ' + i.message}</small></div><button class="ib" data-a="apagar-contacto" data-id="${i.id}" aria-label="Apagar registo">${ic('close')}</button></div>`)
        : h`<p class="d">Ainda não há contactos registados.</p>`}</div>`;
  },

  editar(x) {
    const f = x.f, dias = f.bmonth ? N.diasMes(f.byear || 2000, f.bmonth) : 31;
    return h`${barra(x.id ? 'Editar' : 'Nova pessoa', h`<button class="bt p" data-a="guardar-pessoa">Guardar</button>`)}
      <div class="cartao"><div style="display:grid;justify-items:center;gap:8px;margin-bottom:12px"><button data-a="foto" aria-label="Escolher foto">${cara({ ...f, name: f.name || '?' }, 92)}</button>
        <span class="d">${f.photo ? h`<button data-a="sem-foto"><u>Remover foto</u></button>` : 'Toque na imagem para escolher uma foto'}</span></div>
        ${campo('name', f.name, 'Nome', h`autocapitalize="words" autocomplete="off"`)}${x.erro && h`<p class="erro">${x.erro}</p>`}
        ${campo('nickname', f.nickname, 'Como lhe chama (ex.: Zé, Mãe, Dr. Silva)', h`autocapitalize="words" autocomplete="off"`)}<p class="dica" style="margin:-4px 2px 10px">Usado nas mensagens sugeridas. Se ficar vazio, usa o primeiro nome.</p>
        ${campo('phone', f.phone, 'Telefone', h`type="tel" autocomplete="off"`)}${campo('email', f.email, 'Email', h`type="email" autocapitalize="none" autocomplete="off"`)}</div>
      <div class="cartao"><h3>${ic('people')}Grupos</h3><div class="chips">${N.grupos(D).map(g => { const on = f.grupos.includes(g.id); return h`<button class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-a="grupo-pessoa" data-v="${g.id}">${on ? '✓ ' : h`<i style="background:${N.css(g.color)}"></i>`}${g.name}</button>`; })}
        <button class="chip" data-a="grupo">+ Novo grupo</button></div></div>
      <div class="cartao"><h3>${ic('chat')}Manter contacto</h3>${chips('every', N.EVERY, N.EVERY_N, f.every)}<p class="dica">Falar pelo menos com esta frequência. O prazo conta a partir do último contacto registado.</p></div>
      <div class="cartao"><h3>${ic('cake')}Aniversário</h3><div class="tres">
        <select data-k="bday" data-n aria-label="Dia"><option value="0">Dia</option>${Array.from({ length: dias }, (_, i) => h`<option ${i + 1 === f.bday ? 'selected' : ''} value="${i + 1}">${i + 1}</option>`)}</select>
        <select data-k="bmonth" data-n data-r aria-label="Mês" style="flex:1.6"><option value="0">Mês</option>${N.MESES.map((m, i) => h`<option ${i + 1 === f.bmonth ? 'selected' : ''} value="${i + 1}">${m}</option>`)}</select>
        ${campo('byear', f.byear || '', 'Ano', h`inputmode="numeric" maxlength="4" data-n`)}</div><p class="dica" style="margin:0 2px">O ano é opcional.</p>
        <hr>${visto('bday_on_day', f.bday_on_day, 'Avisar no próprio dia')}<span class="sub">Avisar também antes</span>${chips('bday_before', ANTES, ANTES_N, f.bday_before)}</div>
      <div class="cartao"><h3>${ic('message')}Mensagens sugeridas</h3><span class="sub">Tom</span>${chips('tone', [0, 1], ['Pessoal', 'Profissional'], f.tone)}<span class="sub">Tamanho</span>${chips('long_msg', [0, 1], ['Curtas', 'Longas'], f.long_msg)}</div>
      <div class="cartao"><h3>${ic('edit')}Notas e preferências</h3>${area('notes', f.notes, 'Notas: assuntos para a próxima conversa, família, trabalho…')}${area('likes', f.likes, 'Gosta de…')}${area('avoid', f.avoid, 'Coisas a evitar…')}</div>`;
  },

  lembrete(x) {
    const f = x.f, p = N.acha(D, 'people', f.person), novo = !x.id, auto = N.gerido(f), anos = p && N.temAnos(p);
    const tipos = [N.ONCE, N.REPEAT, ...(anos ? [N.BIRTHDAY] : [])], OFF = [0, 1, 3, 7, 14, 30];
    return h`${barra(novo ? 'Novo lembrete' : 'Lembrete', !novo && !auto && h`<button class="ib" data-a="apagar-lembrete" data-id="${x.id}" aria-label="Apagar">${ic('delete')}</button>`, !auto && h`<button class="bt p" data-a="guardar-lembrete">Guardar</button>`)}
      <div class="cartao"><h3>${ic('person')}Pessoa</h3>${p && novo ? h`<button class="abre" style="width:100%" data-a="escolher-pessoa">${cara(p, 46)}<span><b>${p.name}</b><small>Toque para mudar</small></span></button>` : p ? linhaPessoa(p) : h`<button class="bt" data-a="escolher-pessoa">Escolher pessoa</button>`}</div>
      ${auto ? h`<div class="cartao"><h3>${ic(f.kind === N.BIRTHDAY ? 'cake' : 'chat')}${f.text}</h3><p class="d">${f.kind === N.KEEP ? `Lembrete automático de manter contacto (${N.nomeFreq(p.every).toLowerCase()}). É recalculado sempre que regista um contacto.`
          : 'Lembrete automático de aniversário. Altere os avisos na ficha da pessoa (Editar → Aniversário).'}</p>${opt(N.quando(f.due_at, Date.now()), 'Próxima data')}</div>`
      : h`<div class="cartao"><h3>${ic('notif')}Lembrete</h3>${campo('text', f.text, 'O quê? Ex.: comprar prenda, agendar jantar')}${x.erro && h`<p class="erro">${x.erro}</p>`}
          <span class="sub">Tipo</span>${chips('kind', tipos, ['Único', 'Recorrente', 'Aniversário'], f.kind)}${p && !anos && h`<p class="dica">Para lembretes de aniversário, indique primeiro a data de aniversário na ficha.</p>`}</div>
        <div class="cartao"><h3>${ic('calendar')}Quando</h3>${f.kind === N.BIRTHDAY ? h`${chips('offset_days', OFF, ['No dia', '1 dia antes', '3 dias antes', '1 semana antes', '2 semanas antes', '1 mês antes'], f.offset_days)}<p class="dica" style="margin-bottom:10px">Aniversário: ${N.textoAnos(p)}</p>`
          : h`<span class="sub">Dia</span><input type="date" data-k="dia" value="${f.dia}" aria-label="Dia">`}<span class="sub">Hora</span><input type="time" data-k="hora" value="${f.hora}" aria-label="Hora">
          ${f.kind === N.REPEAT && h`<span class="sub">Repetir a cada</span>${campo('n', f.n, 'Quantos', h`inputmode="numeric" maxlength="3" data-n`)}${chips('unit', [1, 2, 3, 4], ['Dias', 'Semanas', 'Meses', 'Anos'], f.unit)}`}</div>`}
      ${f.auto === N.A_FOLLOW && h`<p class="dica fora">Follow-up automático: fecha sozinho quando registar o próximo contacto com esta pessoa.</p>`}
      ${!novo && h`<div style="padding:0 14px"><button class="bt p" data-a="feito" data-id="${x.id}" data-v="volta">Marcar como feito</button></div>`}`;
  },

  parabens(x) {
    const p = N.acha(D, 'people', x.id), n = N.primeiro(p), d = x.dia - N.diaMs(Date.now()), id = D.t.gifts.filter(g => g.person === p.id && !g.done), env = N.historico(D, p.id).filter(i => i.message).slice(0, 4);
    const ms = x.modelos.length ? Array.from({ length: Math.min(4, x.modelos.length) }, (_, k) => x.modelos[(x.desde + k) % x.modelos.length]) : [];
    return h`${barra('Mensagem de parabéns')}<div class="cartao centro"><div style="display:grid;justify-items:center">${cara(p, 76)}</div><h2 style="font-size:19px;font-weight:800;margin-top:10px">🎂 ${d < 0 ? 'Ontem foi' : d === 0 ? 'Hoje é' : d === 1 ? 'Amanhã é' : ''} ${d > 1 ? 'Aniversário' : 'o aniversário'} de ${n}</h2>${x.idade > 0 && h`<span class="d">Faz ${x.idade} anos</span>`}</div>
      ${(id.length > 0 || p.likes || p.avoid) && h`<div class="cartao"><h3>${ic('gift')}Ideias de prenda</h3>${id.map(g => h`<div>• ${g.text}</div>`)}${p.likes && opt(p.likes, 'Gosta de')}${p.avoid && opt(p.avoid, 'Evitar')}</div>`}
      ${env.length > 0 && h`<div class="cartao"><h3>${ic('history')}Mensagens enviadas antes</h3>${env.map(i => opt(N.data(i.at, Date.now()) + ' · ' + N.MEIOS[i.medium], i.message))}<p class="dica">As sugestões abaixo evitam os modelos que já usou com ${n}.</p></div>`}
      <div class="cartao"><h3>${ic('message')}Escolha uma mensagem</h3>${ms.length ? ms.map(m => h`<button class="caixa" data-a="usar-modelo" data-id="${m.id}">${N.preencher(m.text, p, x.idade)}</button>`) : h`<p class="d">Não há modelos de aniversário. Crie-os no separador Modelos.</p>`}
        ${x.modelos.length > 4 && h`<button class="bt" data-a="mais-modelos">Outras sugestões</button>`}</div>
      <div class="cartao"><h3>${ic('edit')}A sua mensagem</h3><textarea data-k="texto" id="msg" rows="5" placeholder="Escreva ou escolha uma sugestão" aria-label="Mensagem">${x.f.texto}</textarea>
        ${N.digitos(p.phone) && h`<button class="bt p" data-a="enviar-parabens" data-v="${N.WHATSAPP}">Enviar por WhatsApp</button><button class="bt" data-a="enviar-parabens" data-v="${N.SMS}">Enviar por SMS</button>`}
        <button class="bt" data-a="enviar-parabens" data-v="${N.OUTRO}">Partilhar noutra app…</button><p class="dica">Ao voltar, a app pergunta se quer registar a mensagem no histórico de ${n}.</p></div>`;
  },

  resumo(x) {
    const { a, m } = x.f, agora = Date.now(), hoje = N.diaMs(agora), r = N.resumo(D, a, m, agora), g = D.prefs.goal, max = Math.max(g, 1, ...r.semanas.map(s => s.n));
    const l = (ps, f, nada) => ps.length ? ps.map(p => linhaPessoa(p, f && f(p), N.saude(p, hoje))) : h`<p class="d">${nada}</p>`;
    return h`${barra(`${maius(N.MESES[m - 1])} de ${a}`, h`<button class="ib" data-a="mes" data-v="-1" aria-label="Mês anterior">${ic('prev')}</button><button class="ib" data-a="mes" data-v="1" aria-label="Mês seguinte">${ic('next')}</button>`)}
      <div class="cartao nums"><div><b>${r.falou.length}</b>pessoas contactadas</div><div><b>${r.contactos}</b>contactos registados</div><div><b>${r.atraso.length}</b>em atraso agora</div></div>
      <div class="cartao"><h3>${ic('chart')}Metas semanais</h3>${g > 0 ? h`<p class="d" style="margin-bottom:10px">${r.cumpridas} de ${r.semanas.length} semanas com a meta cumprida (${pl(g, 'pessoa', 'pessoas')} por semana)</p>
        ${r.semanas.map(s => h`<div class="barra"><span>${N.data(N.em(s.dia, 0), agora)}</span><div><div class="${s.n >= g ? 'sim' : ''}" style="width:${s.n / max * 100}%"></div></div><b>${s.n}</b></div>`)}` : h`<p class="d">Sem meta semanal definida (Definições).</p>`}</div>
      <div class="cartao"><h3>${ic('check')}Com quem falou</h3>${l(r.falou, null, 'Nenhum contacto registado neste mês.')}</div>
      <div class="cartao"><h3>${ic('warn')}Em atraso face à frequência</h3>${l(r.atraso, p => p.last_at > 0 ? 'Último contacto ' + N.ha(N.diasSem(p, hoje)) : 'Ainda sem contactos', 'Ninguém em atraso. 👏')}</div>
      <div class="cartao"><h3>${ic('cake')}Aniversários em ${N.MESES[r.mesSeguinte - 1]}</h3>${l(r.anos, p => { const i = p.byear > 0 ? a + (m === 12 ? 1 : 0) - p.byear : 0; return `${p.bday} de ${N.MESES[p.bmonth - 1]}` + (i > 0 ? ` · faz ${i} anos` : ''); }, 'Nenhum aniversário.')}</div>`;
  },

  definicoes() {
    const f = D.prefs, agora = Date.now(), cal = N.porCalendario(D, agora).length, G = [0, 2, 3, 5, 7, 10];
    return h`${barra('Definições')}
      <div class="cartao"><h3>${ic('cloud')}Cópia de segurança</h3><p class="d">Os dados só existem neste telemóvel. Exporte um ficheiro e guarde-o no iCloud Drive (Guardar em Ficheiros). ${f.last_export ? `Última exportação: ${N.data(f.last_export, agora)}.` : 'Ainda não exportou nenhuma cópia.'} O mesmo ficheiro serve na app Android.</p>
        <button class="bt p" data-a="exportar">Exportar cópia</button><button class="bt" data-a="restaurar">Restaurar cópia</button></div>
      <div class="cartao"><h3>${ic('calendar')}Avisos no Calendário</h3><p class="d">O iPhone não deixa uma app destas avisar sozinha com ela fechada. Por isso, os aniversários e os seus lembretes vão para o Calendário, que avisa à hora certa. Tudo é feito no telemóvel.</p>
        <span class="sub">Hora da manhã (aniversários e sugestões)</span><input type="time" data-k="morning" data-h value="${N.hm(f.morning)}" aria-label="Hora da manhã">
        <span class="sub">Lembrar de abrir o Círculo e ver com quem falar</span>${chips('olhar', [0, 3, 2, 1], ['Não', 'À segunda', 'Segunda e quinta', 'Todos os dias'], f.olhar)}
        ${cal ? h`<button class="bt p" data-a="calendario">Pôr ${pl(cal, 'aviso', 'avisos')} no Calendário</button>` : D.t.people.length > 0 && h`<p class="dica">Está tudo no Calendário.</p>`}
        ${Object.keys(f.calendario).length > 0 && h`<button class="bt" data-a="calendario-tudo">Voltar a pôr tudo</button>`}</div>
      <div class="cartao"><h3>${ic('chart')}Metas e sugestões</h3><span class="sub">Pessoas diferentes a contactar por semana</span>${chips('goal', G, ['Sem meta', ...G.slice(1)], f.goal)}
        <span class="sub">Pessoas sugeridas por dia</span>${chips('suggest_n', [2, 3, 4], [2, 3, 4], f.suggest_n)}<hr>
        <span class="sub">Frequência para pessoas novas</span>${chips('def_every', N.EVERY, N.EVERY_N, f.def_every)}<span class="sub">Aviso de aniversário antes (pessoas novas)</span>${chips('def_bday_before', ANTES, ANTES_N, f.def_bday_before)}</div>
      <div class="cartao"><h3>${ic('people')}Pessoas e modelos</h3>${opt('Grupos', 'Criar, mudar o nome, a cor e a ordem', 'abrir', 'grupos')}${opt('Importar dos contactos', 'Escolher pessoas de um ficheiro de contactos do iPhone', 'abrir', 'importar')}
        ${opt('Repor modelos de origem', 'Volta a acrescentar os modelos incluídos que tenha apagado', 'repor-modelos')}</div>
      <div class="cartao"><h3>${ic('settings')}Aparência</h3>${chips('theme', [0, 1, 2], ['Automático', 'Claro', 'Escuro'], f.theme)}</div>
      <div class="cartao">${opt('Círculo para iPhone v' + VERSAO, 'Sem publicidade. Os dados ficam no telemóvel.')}</div>`;
  },

  grupos() {
    const gs = N.grupos(D);
    return h`${barra('Grupos', h`<button class="ib" data-a="grupo" aria-label="Novo grupo">${ic('add')}</button>`)}<div class="cartao">${gs.length ? gs.map((g, i) => { const n = D.t.person_groups.filter(x => x.grp === g.id).length; return h`<div class="linha" style="gap:0">
      <div class="abre"><span><b><i style="display:inline-block;width:12px;height:12px;border-radius:6px;margin-right:8px;background:${N.css(g.color)}"></i>${g.name}</b><small>${pl(n, 'pessoa', 'pessoas')}</small></span></div>
      ${i > 0 && h`<button class="ib" data-a="subir-grupo" data-id="${g.id}" aria-label="Subir ${g.name}">${ic('up')}</button>`}<button class="ib" data-a="grupo" data-id="${g.id}" aria-label="Editar ${g.name}">${ic('edit')}</button>
      <button class="ib" data-a="apagar-grupo" data-id="${g.id}" aria-label="Apagar ${g.name}">${ic('delete')}</button></div>`; }) : h`<p class="d">Sem grupos. Toque em + para criar.</p>`}</div>`;
  },

  importar(x) {
    const f = x.f;
    if (!f.lista) return h`${barra('Importar contactos')}<div class="cartao"><h3>${ic('import')}Trazer pessoas do iPhone</h3><p class="d">O iPhone não deixa a app ler os contactos diretamente, mas pode exportá-los para um ficheiro:</p>
      <ol class="passos"><li>Abra a app <b>Contactos</b> e toque em <b>Listas</b>, no canto superior esquerdo.</li><li>Toque sem largar numa lista (por exemplo <b>Todos os contactos</b>) e escolha <b>Exportar</b>.</li>
      <li>Escolha <b>Guardar em Ficheiros</b>.</li><li>Volte aqui e escolha esse ficheiro.</li></ol><button class="bt p" data-a="ficheiro-vcf">Escolher ficheiro de contactos</button>
      <p class="dica">O ficheiro é lido só neste telemóvel e a seguir escolhe quem entra no seu círculo. Depois pode apagar o ficheiro.</p></div>`;
    return h`${barra('Importar contactos', h`<button class="bt p" data-a="importar-sel" id="bt-sel">${textoSel(f)}</button>`)}<div style="padding:4px 14px 0"><input type="search" id="procura-c" value="${f.q}" placeholder="Procurar…" aria-label="Procurar" autocomplete="off"></div><div id="lista">${listaContactos(f)}</div>`;
  },
};
const textoSel = f => f.sel.size ? `Importar ${f.sel.size}` : 'Importar';
function listaContactos(f) {
  const q = N.dobrar(f.q), l = f.lista.map((c, i) => [c, i]).filter(([c]) => !q || N.dobrar(c.name).includes(q));
  return h`<div class="cartao">${l.slice(0, 300).map(([c, i]) => h`<label class="ver"><input type="checkbox" data-a="sel" data-v="${i}" ${f.sel.has(i) ? 'checked' : ''} ${c.ja ? 'disabled' : ''}><span class="opt"><b>${c.name}</b><small>${c.ja ? 'Já está no círculo' : [c.phone, N.textoAnos(c)].filter(Boolean).join(' · ')}</small></span></label>`)}
    ${l.length > 300 && h`<p class="d">Mais ${l.length - 300}. Use a pesquisa para os encontrar.</p>`}${!l.length && h`<p class="d">Nenhum contacto encontrado.</p>`}</div>`;
}
const ligacoes = p => D.t.relations.filter(r => r.person === p.id).map(r => [N.acha(D, 'people', r.other), r]).filter(([o]) => o);
function temasDe(p) {
  const hoje = N.diaMs(Date.now()), u = N.historico(D, p.id)[0], l = [];
  if (p.notes.trim()) l.push('📝 ' + p.notes.trim());
  if (u) l.push(`Último contacto: ${N.ha(hoje - N.diaMs(u.at))} · ${N.MEIOS[u.medium]} · ${u.by_me ? 'fui eu' : 'foi ' + N.primeiro(p)}` + (u.note ? `\n“${u.note}”` : ''));
  const lig = ligacoes(p).map(([o, r]) => `${N.primeiro(o)} (${(N.RELACOES[r.kind] || 'Outro').toLowerCase()})`);
  if (lig.length) l.push('Perguntar por: ' + new Intl.ListFormat('pt', { type: 'conjunction' }).format(lig));
  const g = [p.likes.trim() && 'Gosta de: ' + p.likes.trim(), p.avoid.trim() && 'Evitar: ' + p.avoid.trim()].filter(Boolean).join('\n');
  if (g) l.push(g);
  return l.join('\n\n');
}

// ------------------------------------------------------------------ Diálogos
function abrirDlg(tipo, f) { dlg = { tipo, f }; desenharDlg(); const d = $('#dlg'); if (!d.open) d.showModal(); d.scrollTop = 0; }
function fecharDlg() { dlg = null; const d = $('#dlg'); if (d.open) d.close(); }
$('#dlg').addEventListener('close', () => { if (!$('#dlg').open) dlg = null; }); // o evento chega depois de se poder ter aberto outro
const desenharDlg = () => { $('#dlg').innerHTML = DLG[dlg.tipo](dlg.f); };
/** Pergunta simples; "sim" corre no próprio toque (preciso para partilhar ficheiros no iPhone). */
const perguntar = (titulo, texto, botao, sim, mau) => abrirDlg('pergunta', { titulo, texto, botao, sim, mau });
const informar = (titulo, texto) => abrirDlg('pergunta', { titulo, texto });
const fim = (...b) => h`<div class="fim">${b}</div>`;
const cancelar = (t = 'Cancelar') => h`<button class="bt" data-a="fechar">${t}</button>`;

const DLG = {
  pergunta: f => h`<h2>${f.titulo}</h2><p class="d" style="white-space:pre-line">${f.texto}</p>${f.sim ? fim(cancelar(f.nao), h`<button class="bt ${f.mau ? 'mau' : 'p'}" style="margin:0" data-a="sim">${f.botao}</button>`) : fim(cancelar('OK'))}`,
  escolher: f => h`<h2>${f.titulo}</h2>${f.lista.map((t, i) => h`<button class="escolha" data-a="escolhido" data-v="${i}">${t}</button>`)}${fim(cancelar())}`,
  registar(f) {
    const p = N.acha(D, 'people', f.person), n = N.primeiro(p), hoje = N.iso(N.diaMs(Date.now()));
    return h`<div class="linha" style="margin-bottom:8px">${cara(p, 44)}<h2 style="margin:0 0 0 6px">${f.voltou ? `Falou com ${n}?` : `Registar contacto com ${n}`}</h2></div>
      <span class="sub">Data</span><input type="date" data-k="dia" max="${hoje}" value="${f.dia}" aria-label="Data"><span class="sub">Meio</span>${chips('medium', N.MEIOS.map((_, i) => i), N.MEIOS, f.medium)}
      <span class="sub">Quem tomou a iniciativa</span>${chips('by_me', [1, 0], ['Fui eu', 'Foi ' + n], f.by_me)}
      ${f.by_me === 1 && h`<span class="sub">Follow-up se não houver resposta</span>${chips('seguir', [0, 1, 2, 3, 7], ['Não', '1 dia', '2 dias', '3 dias', '1 semana'], f.seguir)}<p class="dica">Cria um lembrete que fecha sozinho quando registar o próximo contacto com ${n}.</p>`}
      ${f.message && h`<span class="sub">Mensagem enviada</span><div class="caixa">${f.message}</div>`}<span class="sub">Nota</span>${area('note', f.note, 'Opcional: sobre o que falaram')}
      ${fim(cancelar(f.voltou ? 'Não' : 'Cancelar'), h`<button class="bt p" data-a="registar-ok">Registar</button>`)}`;
  },
  contactar(f) {
    const p = N.acha(D, 'people', f.person), t = temasDe(p), b = { [N.CALL]: 'Ligar', [N.WHATSAPP]: 'Abrir WhatsApp', [N.SMS]: 'Abrir Mensagens', [N.EMAIL]: 'Abrir email' }[f.medium] || 'Partilhar';
    return h`<h2>${p.name}</h2>${t && h`<span class="sub">Temas de conversa</span><div class="caixa">${t}</div>`}
      ${f.medium !== N.CALL && h`<span class="sub">Mensagem sugerida</span><textarea data-k="texto" rows="4" aria-label="Mensagem">${f.texto}</textarea>${f.modelos.length > 1 && h`<button class="bt" data-a="outra">Outra sugestão</button>`}`}
      ${!t && f.medium === N.CALL && h`<p class="d">Ainda não há notas nem contactos com ${N.primeiro(p)}.</p>`}${fim(cancelar(), h`<button class="bt p" data-a="contactar-ok">${b}</button>`)}`;
  },
  modelo: f => h`<h2>${f.id ? 'Editar modelo' : 'Novo modelo'}</h2><span class="sub">Tipo</span>${chips('type', [0, 1, 2], N.TIPOS, f.type)}<span class="sub">Tamanho</span>${chips('size', [0, 1], N.TAMANHOS, f.size)}
    <span class="sub">Texto</span><textarea data-k="text" rows="5" placeholder="Ex.: Parabéns, {primeiro_nome}!" aria-label="Texto">${f.text}</textarea><p class="dica">Variáveis: {nome}, {primeiro_nome} (como lhe chama), {idade}</p>
    ${fim(f.id && h`<button class="bt mau" data-a="apagar-modelo">Apagar</button>`, cancelar(), h`<button class="bt p" data-a="guardar-modelo">Guardar</button>`)}`,
  grupo: f => h`<h2>${f.id ? 'Editar grupo' : 'Novo grupo'}</h2>${campo('name', f.name, 'Nome do grupo')}<span class="sub">Cor</span><div class="chips">${N.CORES.map((c, i) => h`<button class="cor ${c === f.color ? 'on' : ''}" style="background:${N.css(c)}" data-a="chip" data-k="color" data-v="${c}" aria-label="Cor ${i + 1}" aria-pressed="${c === f.color}"></button>`)}</div>
    ${fim(cancelar(), h`<button class="bt p" data-a="guardar-grupo">Guardar</button>`)}`,
  calendario: f => h`<h2>${pl(f.lista.length, 'aviso', 'avisos')} para o Calendário</h2>${f.lista.slice(0, 5).map(e => h`<div class="linha">${ic('calendar')}<span style="min-width:0;overflow-wrap:anywhere">${e.titulo}</span></div>`)}${f.lista.length > 5 && h`<p class="d">e mais ${f.lista.length - 5}.</p>`}
    <ol class="passos"><li>Toque em <b>Continuar</b>. Se aparecer o <b>Calendário</b>, escolha-o e adicione todos os eventos.</li><li>Se não aparecer, escolha <b>Guardar em Ficheiros</b>. Depois abra a app <b>Ficheiros</b>, toque no ficheiro <b>circulo.ics</b> e adicione todos.</li></ol>
    ${f.mudou > 0 && h`<p class="dica">${pl(f.mudou, 'aviso mudou', 'avisos mudaram')}: se ficar repetido no Calendário, apague lá o antigo.</p>`}
    ${f.partilhado ? h`<p><b>Os avisos ficaram no Calendário?</b></p>${fim(h`<button class="bt" data-a="calendario-ok">Tentar de novo</button>`, h`<button class="bt p" data-a="calendario-sim">Sim, ficaram</button>`)}` : fim(cancelar(), h`<button class="bt p" data-a="calendario-ok">Continuar</button>`)}`,
};

// ------------------------------------------------------------------ Contactar, partilhar e ficheiros
function novoRegisto(person, o = {}) {
  const p = N.acha(D, 'people', person);
  abrirDlg('registar', { person, medium: p.last_medium >= 0 ? p.last_medium : N.CALL, dia: N.iso(N.diaMs(Date.now())), by_me: 1, seguir: 0, note: '', message: '', template: 0, lembrete: 0, ...o });
}
/** Abre a app do meio escolhido e fica à espera do regresso para propor o registo. */
async function contactarPor(person, medium, message, template, lembrete) {
  const p = N.acha(D, 'people', person), tel = N.digitos(p.phone), m = encodeURIComponent(message);
  const espera = () => { D.prefs.pendente = { person, medium, message, template, lembrete, em: Date.now() }; return gravar(); };
  if (medium === N.OUTRO) {
    try {
      if (navigator.share) await navigator.share({ text: message });
      else { await navigator.clipboard.writeText(message); avisar('Mensagem copiada.'); }
    } catch (e) { if (e.name !== 'AbortError') avisar('Não foi possível partilhar.'); return; }
    await espera(); verPendente(true); return;
  }
  espera();
  if (medium === N.WHATSAPP) { const a = document.createElement('a'); a.href = `https://wa.me/${N.numeroWa(p.phone)}${m && '?text=' + m}`; a.target = '_blank'; a.rel = 'noopener'; a.click(); }
  else location.href = medium === N.CALL ? 'tel:' + tel : medium === N.SMS ? `sms:${tel}?&body=${m}` : `mailto:${encodeURIComponent(p.email.trim()).replace('%40', '@')}?body=${m}`;
}
function verPendente(ja) {
  const x = D && D.prefs.pendente;
  if (!x || document.visibilityState !== 'visible' || (!ja && Date.now() - x.em < 1500)) return;
  D.prefs.pendente = null; gravar();
  if (N.acha(D, 'people', x.person) && Date.now() - x.em < N.DIA / 2) novoRegisto(x.person, { medium: x.medium, message: x.message, template: x.template, lembrete: x.lembrete, voltou: true });
}
let diaVisto = N.diaMs(Date.now());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !D) return;
  // Num dia novo, atualiza as datas dos separadores (sem mexer num formulário aberto).
  if (N.diaMs(Date.now()) !== diaVisto) { diaVisto = N.diaMs(Date.now()); if (!pilha.length) desenhar(); }
  verPendente();
});

for (const ev of ['focus', 'pageshow']) addEventListener(ev, () => verPendente());

/** Entrega um ficheiro: menu de partilha no telemóvel, descarga no computador. Devolve false se a pessoa cancelar. */
async function entregar(nome, tipo, texto) {
  const f = new File([texto], nome, { type: tipo });
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'), u = URL.createObjectURL(f);
  a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  return true;
}
function escolherFicheiro(aceita, f) {
  const i = document.createElement('input');
  i.type = 'file'; if (aceita) i.accept = aceita;
  i.onchange = async () => { if (i.files[0]) { try { await f(i.files[0]); } catch (e) { informar('Não foi possível concluir', e.message || 'Ficheiro inválido.'); } } i.remove(); };
  document.body.append(i); // no iPhone, um campo fora da página pode perder o ficheiro escolhido
  i.click();
}
/** Reduz a imagem a 384 px (como no Android) e guarda-a; devolve o nome. */
async function guardarFoto(url) {
  const img = new Image();
  await new Promise((ok, mal) => { img.onload = ok; img.onerror = () => mal(new Error('Não foi possível ler a imagem.')); img.src = url; });
  const k = Math.min(1, 384 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const nome = `p${Date.now()}_${Math.floor(Math.random() * 1e6)}.jpg`;
  FOTOS[nome] = c.toDataURL('image/jpeg', 0.88).split(',')[1];
  return nome;
}
/** Apaga as fotos que já ninguém usa. */
function limparFotos() { const u = new Set(D.t.people.map(p => p.photo)); for (const k of Object.keys(FOTOS)) if (!u.has(k)) delete FOTOS[k]; }
/** Avisos já postos no Calendário que deixaram de existir: a app não os consegue apagar de lá. */
function esquecerCalendario() {
  const vivos = new Set(N.eventos(D, 0).map(e => e.chave)), fora = Object.keys(D.prefs.calendario).filter(k => !vivos.has(k));
  for (const k of fora) delete D.prefs.calendario[k];
  return fora.filter(k => k !== 'olhar').length;
}
/** Corre "apagar" e avisa se ficou algum evento a mais no Calendário. */
const apagarE = (apagar, t) => { esquecerCalendario(); apagar(); avisar(esquecerCalendario() ? t + ' Apague também o aviso no Calendário.' : t); };

// ------------------------------------------------------------------ Ações
const ctx = el => el.closest('dialog') ? dlg.f : topoE().f;
const redesenhar = el => el.closest('dialog') ? desenharDlg() : desenhar();
const A = {
  voltar, fechar: fecharDlg,
  tab(b) { if (tab === b.dataset.v) { scrollTo({ top: 0, behavior: 'smooth' }); return; } tab = b.dataset.v; desenhar(); scrollTo(0, 0); },
  abrir(b) { abrir(b.dataset.v, +b.dataset.id || 0, { pessoa: +b.dataset.p || 0 }); },
  'sem-instalar'() { naoInstalar = true; desenhar(); },
  chip(b) {
    const f = ctx(b), k = b.dataset.k;
    f[k] = +b.dataset.v;
    if (f === D.prefs) gravar();
    redesenhar(b);
  },
  sim() { const f = dlg.f; fecharDlg(); f.sim(); },
  escolhido(b) { const f = dlg.f; fecharDlg(); f.sim(+b.dataset.v); },
  filtro(b) { filtro = +b.dataset.v; desenhar(); }, ordem() { ordem = 1 - ordem; desenhar(); }, 'tipo-modelo'(b) { tipoModelo = +b.dataset.v; desenhar(); },
  mes(b) { const f = topoE().f; f.m += +b.dataset.v; if (f.m < 1) { f.m = 12; f.a--; } if (f.m > 12) { f.m = 1; f.a++; } desenhar(); },

  // Contactos
  contactar(b) {
    const p = N.acha(D, 'people', +b.dataset.id), modelos = N.modelosPara(D, p, p.tone ? 2 : 1, 0), m = modelos[0];
    abrirDlg('contactar', { person: p.id, medium: +b.dataset.v, modelos, i: 0, texto: m ? N.preencher(m.text, p, 0) : '', modelo: m ? m.id : 0 });
  },
  outra() { const f = dlg.f, m = f.modelos[++f.i % f.modelos.length]; f.modelo = m.id; f.texto = N.preencher(m.text, N.acha(D, 'people', f.person), 0); desenharDlg(); },
  'contactar-ok'() { const f = dlg.f, c = f.medium === N.CALL; fecharDlg(); contactarPor(f.person, f.medium, c ? '' : f.texto.trim(), c ? 0 : f.modelo, 0); },
  registar(b) { novoRegisto(+b.dataset.id, { by_me: b.dataset.v === 'deles' ? 0 : 1 }); },
  async 'registar-ok'() {
    const f = dlg.f, agora = Date.now(), hoje = N.diaMs(agora), d = Math.min(N.lerIso(f.dia) ?? hoje, hoje);
    N.contactou(D, { person: f.person, at: d === hoje ? agora : N.em(d, 720), medium: f.medium, note: f.note.trim(), message: f.message, template: f.template, by_me: f.by_me }, f.lembrete, f.by_me ? f.seguir : 0, agora);
    fecharDlg(); desenhar(); if (await gravar()) avisar('Contacto registado');
  },
  'apagar-contacto'(b) { perguntar('Apagar este registo?', 'O prazo para o próximo contacto é recalculado.', 'Apagar', () => { N.apagarContacto(D, +b.dataset.id, Date.now()); gravar(); desenhar(); }, true); },
  'usar-modelo'(b) { const x = topoE(), m = N.acha(D, 'templates', +b.dataset.id); x.f = { texto: N.preencher(m.text, N.acha(D, 'people', x.id), x.idade), modelo: m.id }; desenhar(); $('#msg').scrollIntoView({ block: 'center', behavior: 'smooth' }); },
  'mais-modelos'() { topoE().desde += 4; desenhar(); },
  'enviar-parabens'(b) { const x = topoE(), t = x.f.texto.trim(); if (!t) { avisar('Escreva ou escolha uma mensagem.'); return; } contactarPor(x.id, +b.dataset.v, t, x.f.modelo, x.lembrete); },

  // Pessoas
  foto() { escolherFicheiro('image/*', async a => { const x = topoE(), u = URL.createObjectURL(a); try { x.f.photo = await guardarFoto(u); } finally { URL.revokeObjectURL(u); } desenhar(); }); },
  'sem-foto'() { topoE().f.photo = ''; desenhar(); },
  'grupo-pessoa'(b) { const f = topoE().f, g = +b.dataset.v; f.grupos = f.grupos.includes(g) ? f.grupos.filter(x => x !== g) : [...f.grupos, g]; desenhar(); },
  async 'guardar-pessoa'() {
    const x = topoE(), { grupos, ...p } = x.f, novo = !x.id, agora = Date.now();
    const erro = t => { x.erro = t; desenhar(); scrollTo(0, 0); };
    for (const k of ['name', 'nickname', 'phone', 'email', 'notes', 'likes', 'avoid']) p[k] = p[k].trim();
    if (!p.name) return erro('Indique o nome.');
    if (!p.bday !== !p.bmonth) return erro('No aniversário, indique o dia e o mês.');
    if (p.byear && (p.byear < 1900 || p.byear > new Date().getFullYear())) return erro('O ano de nascimento não parece certo.');
    if (!p.bday) p.byear = 0;
    p.bday = Math.min(p.bday, p.bmonth ? N.diasMes(p.byear || 2000, p.bmonth) : 0);
    if (novo) p.created = agora;
    N.guardar(D, 'people', p); N.porGrupos(D, p.id, grupos);
    N.sincronizar(D, p, novo || x.antes !== [p.bmonth, p.bday, p.byear].join(), agora);
    limparFotos(); esquecerCalendario();
    if (novo) { pilha[pilha.length - 1] = { e: 'pessoa', id: p.id, f: {} }; desenhar(); scrollTo(0, 0); } else voltar();
    if (await gravar(true)) avisar('Guardado');
  },
  'apagar-pessoa'(b) {
    const p = N.acha(D, 'people', +b.dataset.id);
    perguntar(`Apagar ${p.name}?`, 'A pessoa, os lembretes, as prendas e todo o histórico serão apagados.', 'Apagar', () => { apagarE(() => N.apagarPessoa(D, p.id), 'Pessoa apagada.'); limparFotos(); gravar(true); voltar(); }, true);
  },
  prenda(b) { N.acha(D, 'gifts', +b.dataset.id).done = b.checked ? 1 : 0; gravar(); desenhar(); },
  'nova-prenda'(b) { const f = topoE().f, text = (f.prenda || '').trim(); if (!text) return; N.guardar(D, 'gifts', { id: 0, person: +b.dataset.id, text, done: 0, created: Date.now() }); f.prenda = ''; gravar(); desenhar(); },
  'apagar-prenda'(b) { const g = N.acha(D, 'gifts', +b.dataset.id); perguntar('Apagar a ideia?', g.text, 'Apagar', () => { N.tirar(D, 'gifts', x => x.id === g.id); gravar(); desenhar(); }, true); },
  ligar(b) {
    const p = N.acha(D, 'people', +b.dataset.id), l = N.pessoas(D).filter(o => o.id !== p.id);
    if (!l.length) { informar('Ligações', 'Adicione primeiro outras pessoas para as poder ligar.'); return; }
    abrirDlg('escolher', { titulo: `Ligar ${N.primeiro(p)} a…`, lista: l.map(o => o.name), sim: i => {
      const o = l[i];
      abrirDlg('escolher', { titulo: 'Que relação?', lista: N.RELACOES.map(r => `${N.primeiro(o)} é ${r.toLowerCase()} de ${N.primeiro(p)}`), sim: k => { N.ligar(D, p.id, o.id, k); gravar(); desenhar(); } });
    } });
  },
  desligar(b) { const o = N.acha(D, 'people', +b.dataset.v); perguntar('Remover a ligação?', `${o.name} continua no seu círculo.`, 'Remover', () => { N.desligar(D, +b.dataset.id, o.id); gravar(); desenhar(); }, true); },

  // Grupos e modelos
  grupo(b) { const g = N.acha(D, 'groups_', +b.dataset.id); abrirDlg('grupo', g ? { ...g } : { id: 0, name: '', color: N.CORES[D.t.groups_.length % N.CORES.length], sort: D.t.groups_.length }); },
  'guardar-grupo'() {
    const g = { ...dlg.f, name: dlg.f.name.trim() }, novo = !g.id;
    if (!g.name) { avisar('Escreva o nome do grupo.'); return; }
    N.guardar(D, 'groups_', g); if (novo && topoE().e === 'editar') topoE().f.grupos.push(g.id);
    fecharDlg(); gravar(); desenhar();
  },
  'subir-grupo'(b) { const l = N.grupos(D), i = l.findIndex(g => g.id === +b.dataset.id); [l[i - 1], l[i]] = [l[i], l[i - 1]]; l.forEach((g, k) => { g.sort = k; }); gravar(); desenhar(); },
  'apagar-grupo'(b) { const g = N.acha(D, 'groups_', +b.dataset.id); perguntar(`Apagar o grupo "${g.name}"?`, 'As pessoas não são apagadas.', 'Apagar', () => { N.tirar(D, 'groups_', x => x.id === g.id); N.tirar(D, 'person_groups', x => x.grp === g.id); gravar(); desenhar(); }, true); },
  modelo(b) { const m = N.acha(D, 'templates', +b.dataset.id); abrirDlg('modelo', m ? { ...m } : { id: 0, type: tipoModelo, size: 0, text: '', builtin: 0 }); },
  'guardar-modelo'() { const m = { ...dlg.f, text: dlg.f.text.trim() }; if (!m.text) { avisar('Escreva o texto da mensagem.'); return; } N.guardar(D, 'templates', m); fecharDlg(); gravar(); desenhar(); },
  'apagar-modelo'() { const id = dlg.f.id; perguntar('Apagar este modelo?', dlg.f.text, 'Apagar', () => { N.tirar(D, 'templates', m => m.id === id); gravar(); desenhar(); }, true); },
  'repor-modelos'() { const n = N.reporModelos(D); gravar(); avisar(n ? pl(n, 'modelo reposto', 'modelos repostos') + '.' : 'Todos os modelos de origem já existem.'); },

  // Lembretes
  'escolher-pessoa'() {
    const l = N.pessoas(D), f = topoE().f;
    if (!l.length) { informar('Lembrete', 'Adicione primeiro uma pessoa.'); return; }
    abrirDlg('escolher', { titulo: 'Pessoa', lista: l.map(p => p.name), sim: i => { f.person = l[i].id; if (f.kind === N.BIRTHDAY && !N.temAnos(l[i])) f.kind = N.ONCE; desenhar(); } });
  },
  async 'guardar-lembrete'() {
    const x = topoE(), { dia, hora, ...r } = x.f, p = N.acha(D, 'people', r.person), agora = Date.now(), min = N.lerHm(hora || '09:00');
    if (!p) { A['escolher-pessoa'](); return; }
    r.text = r.text.trim(); r.n = Math.max(1, r.n || 1);
    if (!r.text) { x.erro = 'Escreva o lembrete.'; desenhar(); return; }
    if (r.kind !== N.BIRTHDAY && N.lerIso(dia) === null) { avisar('Escolha o dia.'); return; }
    r.due_at = r.kind === N.BIRTHDAY ? N.prazoAnos(p, r.offset_days, N.diaMs(agora), min) : N.em(N.lerIso(dia), min);
    r.next_at = r.due_at; r.done = 0; r.notified = 0;
    N.guardar(D, 'reminders', r);
    const falta = N.porCalendario(D, agora).some(e => e.chave === 'lembrete-' + r.id);
    voltar();
    if (await gravar()) avisar(falta ? 'Guardado. Falta pôr o aviso no Calendário.' : 'Guardado');
  },
  'apagar-lembrete'(b) { perguntar('Apagar este lembrete?', topoE().f.text, 'Apagar', () => { apagarE(() => N.tirar(D, 'reminders', r => r.id === +b.dataset.id), 'Lembrete apagado.'); gravar(); voltar(); }, true); },
  async feito(b) { N.feito(D, +b.dataset.id, Date.now()); if (b.dataset.v === 'volta') voltar(); else desenhar(); if (await gravar()) avisar('Feito'); },

  // Calendário
  calendario() { const lista = N.porCalendario(D, Date.now()); abrirDlg('calendario', { lista, mudou: lista.filter(e => e.mudou).length }); },
  'calendario-tudo'() { perguntar('Voltar a pôr tudo?', 'Use isto se apagou os avisos do Calendário ou mudou de telemóvel. Se ainda lá estiverem, podem ficar repetidos.', 'Continuar', () => { D.prefs.calendario = {}; gravar(); desenhar(); A.calendario(); }); },
  async 'calendario-ok'() {
    const f = dlg.f;
    if (await entregar('circulo.ics', 'text/calendar', N.ics(f.lista, PAGINA, Date.now())) && dlg && dlg.f === f) { f.partilhado = true; desenharDlg(); }
  },
  'calendario-sim'() { N.marcarCalendario(D, dlg.f.lista); fecharDlg(); gravar(); desenhar(); avisar('Avisos tratados.'); },

  // Cópias e contactos
  async exportar() {
    const agora = Date.now();
    if (!await entregar(`circulo-${N.iso(N.diaMs(agora))}.json`, 'application/json', N.exportar(D, FOTOS, agora))) return;
    D.prefs.last_export = agora; await gravar(); desenhar(); avisar('Cópia exportada.');
  },
  restaurar() {
    const f = () => escolherFicheiro('', async a => {
      const r = N.importar(await a.text(), D.prefs);
      D = r.D; FOTOS = r.fotos;
      for (const p of D.t.people) N.sincronizar(D, p, false, Date.now());
      const n = pilha.length; await gravar(true);
      if (n && topoE().e === 'definicoes') topoE().f = D.prefs;
      desenhar(); avisar(pl(D.t.people.length, 'pessoa restaurada', 'pessoas restauradas') + '.');
    });
    if (D.t.people.length) perguntar('Restaurar cópia?', 'Todos os dados atuais serão substituídos pelos da cópia.', 'Escolher ficheiro', f, true); else f();
  },
  'ficheiro-vcf'() {
    escolherFicheiro('', async a => {
      const l = N.lerVcf(await a.text());
      if (!l.length) throw new Error('Este ficheiro não tem contactos. Escolha o ficheiro .vcf exportado pela app Contactos.');
      for (const c of l) c.ja = N.jaExiste(D, c);
      topoE().f.lista = l; desenhar();
    });
  },
  sel(b) { const f = topoE().f, i = +b.dataset.v; if (b.checked) f.sel.add(i); else f.sel.delete(i); $('#bt-sel').textContent = textoSel(f); },
  async 'importar-sel'(b) {
    const f = topoE().f, agora = Date.now(); let n = 0;
    if (!f.sel.size) { avisar('Escolha quem quer importar.'); return; }
    b.disabled = true;
    for (const i of f.sel) {
      const { ja, foto, ...c } = f.lista[i];
      const p = N.guardar(D, 'people', { ...N.pessoaNova(D.prefs), ...c, created: agora });
      if (foto) try { p.photo = await guardarFoto('data:image/jpeg;base64,' + foto); } catch { /* foto num formato que o navegador não lê: fica sem foto */ }
      N.sincronizar(D, p, true, agora); n++;
    }
    tab = 'pessoas'; voltar();
    if (await gravar(true)) avisar(pl(n, 'pessoa importada', 'pessoas importadas') + '.');
  },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b && b.type !== 'checkbox') A[b.dataset.a](b);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'procura') { procura = t.value; $('#lista').innerHTML = listaPessoas(); return; }
  if (t.id === 'procura-c') { topoE().f.q = t.value; $('#lista').innerHTML = listaContactos(topoE().f); return; }
  const k = t.dataset.k;
  if (!k) return;
  const f = ctx(t);
  if (topoE() && topoE().erro) { topoE().erro = ''; const e2 = $('#app .erro'); if (e2) e2.remove(); }
  if (t.type === 'checkbox') f[k] = t.checked ? 1 : 0;
  else if ('h' in t.dataset) { if (t.value) f[k] = N.lerHm(t.value); }
  else f[k] = 'n' in t.dataset ? parseInt(t.value, 10) || 0 : t.value;
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.type === 'checkbox' && t.dataset.a) { A[t.dataset.a](t); return; }
  if ('r' in t.dataset) { const f = topoE().f; if (f.bmonth) f.bday = Math.min(f.bday, N.diasMes(f.byear || 2000, f.bmonth)); desenhar(); }
  if (t.dataset.k === 'morning' && D.t.people.length) { mudarManha(); gravar(); desenhar(); }
});
/** Nova hora da manhã: os lembretes automáticos passam para essa hora. */
function mudarManha() {
  for (const r of D.t.reminders) if (N.gerido(r) && !r.done) { r.due_at = N.em(N.diaMs(r.due_at), D.prefs.morning); r.next_at = r.due_at; }
}

// ------------------------------------------------------------------ Arranque
(async () => {
  history.replaceState({ n: 0 }, '');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  try {
    bd = await abrirBd();
    const [d, f] = [await ler('dados'), await ler('fotos')];
    const novo = N.dadosNovos();
    D = d ? { t: { ...novo.t, ...d.t }, prefs: { ...novo.prefs, ...d.prefs } } : novo;
    FOTOS = f || {};
  } catch (e) {
    $('#app').innerHTML = h`<div class="cartao"><h3>${ic('warn')}Não foi possível abrir os dados</h3><p class="d">Se estiver em navegação privada, saia dela. Senão, feche a app e volte a abri-la.</p></div>`.s;
    return;
  }
  // Lembretes concluídos há mais de 90 dias deixam de ser precisos.
  N.tirar(D, 'reminders', r => r.done && r.done_at < Date.now() - 90 * N.DIA);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  desenhar(); verPendente();
})();
