// Círculo (iPhone) — lógica sem DOM, portada de src/pt/relacoes/core, data e notify/Engine. Testada em test/web.
// Os dados usam as mesmas tabelas e colunas da app Android: as cópias de segurança passam de uma para a outra.
(function (raiz) {
'use strict';

const DIA = 86400000;
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const EVERY = [0, 7, 14, 30, 60, 90, 180, 365];
const EVERY_N = ['Sem frequência', 'Semanal', 'Quinzenal', 'Mensal', '2 em 2 meses', 'Trimestral', 'Semestral', 'Anual'];
const MEIOS = ['Chamada', 'SMS', 'WhatsApp', 'Facebook', 'Messenger', 'Instagram', 'Pessoalmente', 'Email', 'Outro'];
const CALL = 0, SMS = 1, WHATSAPP = 2, EMAIL = 7, OUTRO = 8;
const RELACOES = ['Cônjuge', 'Namorado(a)', 'Filho(a)', 'Pai/Mãe', 'Irmão/Irmã', 'Avô/Avó', 'Neto(a)', 'Primo(a)', 'Tio(a)', 'Sobrinho(a)',
  'Amigo(a)', 'Colega', 'Chefe', 'Subordinado(a)', 'Outro'];
const INVERSA = [0, 1, 3, 2, 4, 6, 5, 7, 9, 8, 10, 11, 13, 12, 14];
const CORES = [0x3D5AFE, 0x00897B, 0xE65100, 0x8E24AA, 0xC62828, 0x2E7D32, 0x0277BD, 0xAD1457, 0x6D4C41, 0x546E7A].map(c => (c | 0xFF000000) | 0);
const TIPOS = ['Aniversário', 'Saudade', 'Profissional'], TAMANHOS = ['Curta', 'Longa'];
const ONCE = 0, REPEAT = 1, KEEP = 2, BIRTHDAY = 3;                             // tipos de lembrete
const A_NONE = 0, A_KEEP = 1, A_DIA = 2, A_ANTES = 3, A_FOLLOW = 4;             // lembretes automáticos
const TABELAS = ['people', 'groups_', 'person_groups', 'interactions', 'reminders', 'templates', 'relations', 'gifts'];

const MODELOS = [
  [0, 0, 'Parabéns, {primeiro_nome}! Que tenhas um dia fantástico 🎉'],
  [0, 0, 'Muitos parabéns, {primeiro_nome}! Um grande abraço e que este ano seja dos melhores.'],
  [0, 0, 'Feliz aniversário, {primeiro_nome}! 🎂 Aproveita muito o teu dia.'],
  [0, 0, 'Parabéns! Que nunca te falte saúde, alegria e boa companhia. Um beijinho grande!'],
  [0, 0, '{primeiro_nome}, hoje o dia é teu! Parabéns e muitas felicidades 🥳'],
  [0, 0, 'Parabéns pelos {idade} anos, {primeiro_nome}! Que venham muitos mais.'],
  [0, 0, 'Um feliz aniversário, {primeiro_nome}! Festeja como mereces.'],
  [0, 1, 'Muitos parabéns, {primeiro_nome}! 🎉 Neste dia especial quero desejar-te muita saúde, sucesso e momentos felizes com quem mais gostas. Obrigado por fazeres parte da minha vida. Aproveita muito o teu dia!'],
  [0, 1, 'Feliz aniversário, {primeiro_nome}! Mais um ano cheio de histórias para contar. Que este novo capítulo te traga tudo o que desejas e ainda mais umas surpresas boas pelo caminho. Um abraço apertado!'],
  [0, 1, 'Parabéns, {primeiro_nome}! 🎂 Hoje é dia de celebrar a pessoa incrível que és. Que os teus {idade} anos sejam vividos com energia, amor e muitas gargalhadas. Temos de combinar algo para festejar!'],
  [0, 1, '{primeiro_nome}, muitos parabéns! Desejo-te um dia cheio de carinho e um ano cheio de conquistas. Que nunca te falte motivo para sorrir. Conta comigo para o que precisares!'],
  [0, 1, 'Parabéns, {primeiro_nome}! Que sorte a minha ter-te por perto. Que este ano te traga saúde, paz e muitas aventuras. Celebra em grande, que mereces tudo de bom! 🥂'],
  [1, 0, 'Olá {primeiro_nome}! Lembrei-me de ti. Como estás?'],
  [1, 0, 'Olá {primeiro_nome}, há quanto tempo! Está tudo bem por aí?'],
  [1, 0, '{primeiro_nome}, temos de pôr a conversa em dia! Quando te dá jeito um café?'],
  [1, 0, 'Olá! Só para saber como andas, {primeiro_nome} 😊'],
  [1, 1, 'Olá {primeiro_nome}! Já passou demasiado tempo desde a última vez que falámos e lembrei-me de ti. Como tens andado? Conta-me as novidades e vamos combinar alguma coisa em breve!'],
  [1, 1, '{primeiro_nome}, estive a pensar em ti e apeteceu-me dar notícias. Por aqui está tudo bem. E contigo, como vão as coisas? Gostava muito de estar contigo um destes dias.'],
  [2, 0, 'Olá {primeiro_nome}, espero que esteja tudo bem. Temos de falar em breve!'],
  [2, 0, 'Bom dia {primeiro_nome}! Como estão a correr as coisas?'],
  [2, 0, 'Olá {primeiro_nome}, lembrei-me de si. Tem disponibilidade para um café esta semana?'],
  [2, 1, 'Olá {primeiro_nome}, espero que esteja tudo bem consigo. Há algum tempo que não falamos e gostava de saber como estão a correr os seus projetos. Se tiver disponibilidade, podíamos marcar um café ou uma chamada rápida nas próximas semanas.'],
  [2, 1, 'Bom dia {primeiro_nome}! Espero que esteja a ter um bom ano. Gostava de retomar o contacto e trocar algumas ideias. Diga-me quando lhe dá mais jeito e combinamos.'],
  [2, 0, 'Muitos parabéns, {primeiro_nome}! Votos de um excelente dia e de um ano cheio de sucessos.'],
];

// ------------------------------------------------------------------ Datas (dias inteiros desde 1970-01-01)

const p2 = n => String(n).padStart(2, '0');
const diaDe = (a, m, d) => Math.floor(Date.UTC(a, m - 1, d) / DIA);
const diaMs = ms => { const x = new Date(ms); return diaDe(x.getFullYear(), x.getMonth() + 1, x.getDate()); };
const amd = dia => { const x = new Date(dia * DIA); return [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()]; };
const diasMes = (a, m) => new Date(Date.UTC(a, m, 0)).getUTCDate();
const em = (dia, min) => { const [a, m, d] = amd(dia); return new Date(a, m - 1, d, Math.floor(min / 60), min % 60).getTime(); };
const minutos = t => { const x = new Date(t); return x.getHours() * 60 + x.getMinutes(); };
const hm = min => p2(Math.floor(min / 60)) + ':' + p2(min % 60);
const lerHm = s => { const [h, m] = String(s).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const iso = dia => { const [a, m, d] = amd(dia); return a + '-' + p2(m) + '-' + p2(d); };
const lerIso = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? diaDe(+m[1], +m[2], +m[3]) : null; };

function ha(d) {
  if (d <= 0) return 'hoje';
  if (d === 1) return 'ontem';
  if (d < 14) return `há ${d} dias`;
  if (d < 60) return `há ${Math.floor(d / 7)} semanas`;
  if (d < 365) return `há ${Math.floor(d / 30)} meses`;
  const a = Math.floor(d / 365);
  return a === 1 ? 'há 1 ano' : `há ${a} anos`;
}
const daqui = d => d < 0 ? (d === -1 ? 'ontem' : `há ${-d} dias`) : d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `daqui a ${d} dias`;
function data(t, agora) {
  const x = new Date(t), s = x.getDate() + ' ' + MESES[x.getMonth()].slice(0, 3);
  return x.getFullYear() === new Date(agora).getFullYear() ? s : s + ' ' + x.getFullYear();
}
function quando(t, agora) {
  const d = diaMs(t) - diaMs(agora);
  const dia = d === 0 ? 'hoje' : d === 1 ? 'amanhã' : d === -1 ? 'ontem'
    : (d > 0 && d < 7 ? SEMANA[new Date(t).getDay()] + ', ' : '') + data(t, agora);
  return dia + ' às ' + hm(minutos(t));
}
const nomeFreq = d => { const i = EVERY.indexOf(d); return i >= 0 ? EVERY_N[i] : d <= 0 ? EVERY_N[0] : `A cada ${d} dias`; };

// ------------------------------------------------------------------ Pessoas

const temAnos = p => p.bmonth >= 1 && p.bmonth <= 12 && p.bday >= 1 && p.bday <= 31;
const textoAnos = p => temAnos(p) ? `${p.bday} de ${MESES[p.bmonth - 1]}` + (p.byear > 0 ? ` de ${p.byear}` : '') : '';
const primeiro = p => (p.name || '').trim().split(/\s+/)[0] || '';
const chamar = p => (p.nickname || '').trim() || primeiro(p);
function iniciais(p) {
  const n = (p.name || '').trim().split(/\s+/).filter(Boolean);
  if (!n.length) return '?';
  return ([...n[0]][0] + (n.length > 1 ? [...n[n.length - 1]][0] : '')).toUpperCase();
}
const dobrar = s => (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const digitos = t => (t || '').replace(/[^0-9+]/g, '');
const chaveTel = t => { const d = (t || '').replace(/\D/g, ''); return d.length < 6 ? '' : d.slice(-9); };
/** Número internacional sem "+", para o wa.me (9 dígitos = Portugal). */
function numeroWa(t) {
  const d = digitos(t);
  return d.startsWith('+') ? d.slice(1) : d.startsWith('00') ? d.slice(2) : d.length === 9 ? '351' + d : d;
}
/** Dia de anos num ano (29/02 passa a 28/02 nos anos comuns). */
const anosEm = (p, a) => diaDe(a, p.bmonth, Math.min(p.bday, diasMes(a, p.bmonth)));
function proximosAnos(p, desde) {
  const a = amd(desde)[0], b = anosEm(p, a);
  return b < desde ? anosEm(p, a + 1) : b;
}
const idadeEm = (p, dia) => temAnos(p) && p.byear > 0 ? amd(dia)[0] - p.byear : 0;
const prazoAnos = (p, antes, desde, min) => em(proximosAnos(p, desde + antes) - antes, min);
const prazoContacto = (p, min) => em(diaMs(p.last_at > 0 ? p.last_at : p.created) + Math.max(1, p.every), min);

/** Saúde da relação: 0 sem frequência, 1 verde, 2 amarelo, 3 vermelho. */
const diasSem = (p, hoje) => hoje - diaMs(p.last_at > 0 ? p.last_at : p.created);
const urgencia = (p, hoje) => p.every <= 0 ? -1 : diasSem(p, hoje) / p.every;
function saude(p, hoje) {
  if (p.every <= 0) return 0;
  const d = diasSem(p, hoje);
  return d >= p.every ? 3 : d >= Math.ceil(p.every * 0.75) ? 2 : 1;
}
function preencher(texto, p, idade) {
  return texto.split('{primeiro_nome}').join(chamar(p)).split('{nome}').join((p.name || '').trim())
    .split('{idade}').join(idade > 0 ? String(idade) : '').replace(/ {2}/g, ' ').replace(/ ,/g, ',').replace(/ !/g, '!');
}

// ------------------------------------------------------------------ Dados

const prefsNovas = () => ({ theme: 0, morning: 540, suggest_n: 3, goal: 5, def_every: 30, def_bday_before: 3, last_export: 0,
  olhar: 2, calendario: {}, pendente: null });
function dadosNovos() {
  const t = {};
  for (const n of TABELAS) t[n] = [];
  ['Família', 'Amigos', 'Trabalho'].forEach((name, i) => t.groups_.push({ id: i + 1, name, color: CORES[i], sort: i }));
  MODELOS.forEach(([type, size, text], i) => t.templates.push({ id: i + 1, type, size, text, builtin: 1 }));
  return { t, prefs: prefsNovas() };
}
const pessoaNova = pr => ({ id: 0, name: '', photo: '', phone: '', email: '', notes: '', bmonth: 0, bday: 0, byear: 0, every: pr.def_every,
  bday_on_day: 1, bday_before: pr.def_bday_before, long_msg: 0, tone: 0, likes: '', avoid: '', created: 0, last_at: 0, last_medium: -1, nickname: '' });
const lembreteNovo = o => ({ id: 0, person: 0, text: '', kind: ONCE, auto: A_NONE, due_at: 0, unit: 3, n: 1, offset_days: 0, nag: 5,
  next_at: null, done: 0, done_at: 0, notified: 0, alarm: 0, ...o });

const acha = (D, tab, id) => D.t[tab].find(x => x.id === id);
/** Acrescenta ou substitui uma linha; devolve-a com id. */
function guardar(D, tab, linha) {
  const l = D.t[tab], i = linha.id ? l.findIndex(x => x.id === linha.id) : -1;
  if (!linha.id) linha.id = l.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  if (i >= 0) l[i] = linha; else l.push(linha);
  return linha;
}
const tirar = (D, tab, f) => { D.t[tab] = D.t[tab].filter(x => !f(x)); };
const comparar = new Intl.Collator('pt', { sensitivity: 'base' }).compare;
const pessoas = D => [...D.t.people].sort((a, b) => comparar(a.name, b.name));
const grupos = D => [...D.t.groups_].sort((a, b) => a.sort - b.sort || comparar(a.name, b.name));
const gruposDe = (D, id) => D.t.person_groups.filter(x => x.person === id).map(x => x.grp);
const historico = (D, id) => D.t.interactions.filter(x => x.person === id).sort((a, b) => b.at - a.at || b.id - a.id);
const lembretes = D => D.t.reminders.filter(r => !r.done && acha(D, 'people', r.person)).sort((a, b) => a.due_at - b.due_at);
const corDe = (D, id) => { const g = gruposDe(D, id), x = grupos(D).find(y => g.includes(y.id)); return x ? x.color : 0x9C877C; };
const css = c => '#' + ((c >>> 0) & 0xFFFFFF).toString(16).padStart(6, '0');
/** Gerido pela ficha da pessoa: não se edita à mão. */
const gerido = r => r.auto === A_KEEP || r.auto === A_DIA || r.auto === A_ANTES;

function porGrupos(D, id, lista) {
  tirar(D, 'person_groups', x => x.person === id);
  for (const grp of new Set(lista)) D.t.person_groups.push({ person: id, grp });
}
function apagarPessoa(D, id) {
  for (const n of ['person_groups', 'interactions', 'reminders', 'gifts']) tirar(D, n, x => x.person === id);
  tirar(D, 'relations', x => x.person === id || x.other === id);
  tirar(D, 'people', x => x.id === id);
}
const desligar = (D, a, b) => tirar(D, 'relations', x => (x.person === a && x.other === b) || (x.person === b && x.other === a));
/** "b" é o/a {kind} de "a"; guarda os dois sentidos. */
function ligar(D, a, b, kind) {
  desligar(D, a, b);
  guardar(D, 'relations', { id: 0, person: a, other: b, kind });
  guardar(D, 'relations', { id: 0, person: b, other: a, kind: INVERSA[kind] ?? 14 });
}

// ------------------------------------------------------------------ Lembretes

/** Mantém os lembretes automáticos de uma pessoa (manter contacto e aniversário). */
function sincronizar(D, p, mudouAnos, agora) {
  const manha = D.prefs.morning, hoje = diaMs(agora);
  const auto = a => D.t.reminders.find(r => r.person === p.id && r.auto === a);
  const marcar = (r, t) => { r.due_at = t; r.next_at = t; r.done = 0; r.notified = 0; };
  const keep = auto(A_KEEP);
  if (p.every > 0) {
    const r = keep || lembreteNovo({ person: p.id, kind: KEEP, auto: A_KEEP });
    r.text = 'Falar com ' + primeiro(p);
    const t = prazoContacto(p, manha);
    if (t !== r.due_at || r.done) marcar(r, t);
    guardar(D, 'reminders', r);
  } else if (keep) tirar(D, 'reminders', r => r.id === keep.id);
  if (!temAnos(p)) { tirar(D, 'reminders', r => r.person === p.id && r.kind === BIRTHDAY); return; }
  const anos = (a, quer, antes, text) => {
    let r = auto(a);
    if (!quer) { if (r) tirar(D, 'reminders', x => x.id === r.id); return; }
    const novo = !r;
    if (novo) r = lembreteNovo({ person: p.id, kind: BIRTHDAY, auto: a });
    r.text = text;
    if (novo || mudouAnos || r.offset_days !== antes) { r.offset_days = antes; marcar(r, prazoAnos(p, antes, hoje, manha)); }
    guardar(D, 'reminders', r);
  };
  anos(A_DIA, !!p.bday_on_day, 0, 'Aniversário de ' + primeiro(p));
  anos(A_ANTES, p.bday_before > 0, p.bday_before, `Aniversário de ${primeiro(p)} daqui a ${p.bday_before} ${p.bday_before === 1 ? 'dia' : 'dias'}`);
  if (mudouAnos) for (const r of D.t.reminders) if (r.person === p.id && r.kind === BIRTHDAY && !gerido(r)) marcar(r, prazoAnos(p, r.offset_days, hoje, minutos(r.due_at)));
}

function atualizarUltimo(D, id) {
  const p = acha(D, 'people', id), u = historico(D, id)[0];
  if (p) { p.last_at = u ? u.at : 0; p.last_medium = u ? u.medium : -1; }
}
function apagarContacto(D, id, agora) {
  const i = acha(D, 'interactions', id);
  if (!i) return;
  tirar(D, 'interactions', x => x.id === id);
  atualizarUltimo(D, i.person);
  sincronizar(D, acha(D, 'people', i.person), false, agora);
}

/** Regista um contacto, fecha os follow-ups da pessoa e, se pedido, cria outro para daqui a N dias. */
function contactou(D, c, lembrete, seguir, agora) {
  const i = guardar(D, 'interactions', { id: 0, person: 0, at: agora, medium: OUTRO, note: '', message: '', template: 0, by_me: 1, ...c });
  atualizarUltimo(D, i.person);
  for (const f of D.t.reminders) if (f.person === i.person && f.auto === A_FOLLOW && !f.done && f.id !== lembrete) fechar(f, agora);
  if (seguir > 0) {
    let t = em(diaMs(i.at) + seguir, D.prefs.morning);
    if (t <= agora) t = agora + 60000;
    guardar(D, 'reminders', lembreteNovo({ person: i.person, auto: A_FOLLOW, due_at: t, next_at: t,
      text: `Sem resposta ${i.message ? 'à mensagem' : 'ao contacto'} de ${data(i.at, agora)} (${MEIOS[i.medium]})? Fazer follow-up` }));
  }
  const p = acha(D, 'people', i.person);
  if (p) sincronizar(D, p, false, agora);
  const r = lembrete && acha(D, 'reminders', lembrete);
  if (r && r.kind !== KEEP) concluir(D, r, agora);
  return i;
}
function fechar(r, agora) { r.done = 1; r.done_at = agora; r.next_at = null; r.notified = 0; }

/** Soma n unidades (1 dia, 2 semana, 3 mês, 4 ano), sem passar do fim do mês. */
function somar(t, unidade, n) {
  const x = new Date(t);
  if (unidade === 1 || unidade === 2) { x.setDate(x.getDate() + n * (unidade === 2 ? 7 : 1)); return x.getTime(); }
  const d = x.getDate();
  x.setDate(1);
  x.setMonth(x.getMonth() + n * (unidade === 4 ? 12 : 1));
  x.setDate(Math.min(d, diasMes(x.getFullYear(), x.getMonth() + 1)));
  return x.getTime();
}
function proximaVez(r, agora) {
  const n = Math.max(1, r.n);
  let t = somar(r.due_at, r.unit, n);
  for (let i = 0; t <= agora && i < 10000; i++) t = somar(t, r.unit, n);
  return t;
}
function concluir(D, r, agora) {
  const p = acha(D, 'people', r.person);
  if (r.kind === REPEAT) r.due_at = proximaVez(r, agora);
  else if (r.kind === BIRTHDAY && p && temAnos(p)) r.due_at = prazoAnos(p, r.offset_days, Math.max(diaMs(r.due_at), diaMs(agora)) + 1, minutos(r.due_at));
  else { fechar(r, agora); return; }
  r.next_at = r.due_at; r.done_at = agora; r.notified = 0;
}
/** Botão "Feito". */
function feito(D, id, agora) {
  const r = acha(D, 'reminders', id);
  if (!r) return;
  if (r.kind === KEEP) contactou(D, { person: r.person, note: 'Marcado como feito no lembrete' }, 0, 0, agora);
  else concluir(D, r, agora);
}
function repete(r) {
  const u = r.unit >= 1 && r.unit <= 4 ? r.unit : 3;
  return r.n <= 1 ? ['', 'Todos os dias', 'Todas as semanas', 'Todos os meses', 'Todos os anos'][u] : `A cada ${r.n} ${['', 'dias', 'semanas', 'meses', 'anos'][u]}`;
}

// ------------------------------------------------------------------ Sugestões, metas e resumo

function sugestoes(D, agora) {
  const hoje = diaMs(agora);
  return pessoas(D).filter(p => p.every > 0 && !(p.last_at > 0 && diaMs(p.last_at) === hoje) && urgencia(p, hoje) >= 0.75)
    .sort((a, b) => urgencia(b, hoje) - urgencia(a, hoje)).slice(0, Math.max(2, D.prefs.suggest_n));
}
function aniversarios(D, dias, agora) {
  const hoje = diaMs(agora);
  return pessoas(D).filter(p => temAnos(p) && proximosAnos(p, hoje) - hoje <= dias).sort((a, b) => proximosAnos(a, hoje) - proximosAnos(b, hoje));
}
const semana = dia => Math.floor((dia - 4) / 7), inicioSemana = s => s * 7 + 4;
/** Pessoas diferentes por semana: Map semana → quantas. */
function porSemana(contactos) {
  const m = new Map();
  for (const c of contactos) { const s = semana(diaMs(c.at)); if (!m.has(s)) m.set(s, new Set()); m.get(s).add(c.person); }
  return new Map([...m].map(([s, x]) => [s, x.size]));
}
function meta(D, agora) {
  const g = D.prefs.goal, ps = porSemana(D.t.interactions), s = semana(diaMs(agora)), n = k => ps.get(k) || 0;
  let serie = 0;
  if (g > 0) { if (n(s) >= g) serie++; for (let k = s - 1; n(k) >= g; k--) serie++; }
  return { feitas: n(s), meta: g, serie };
}
function resumo(D, ano, mes, agora) {
  const a = diaDe(ano, mes, 1), b = diaDe(ano, mes, diasMes(ano, mes)), hoje = diaMs(agora);
  const cs = D.t.interactions.filter(i => i.at >= em(a, 0) && i.at < em(b + 1, 0)).sort((x, y) => x.at - y.at);
  const seg = mes === 12 ? 1 : mes + 1, ps = porSemana(cs), semanas = [];
  for (let s = semana(a); s <= semana(b); s++) semanas.push({ dia: inicioSemana(s), n: ps.get(s) || 0 });
  return { contactos: cs.length, semanas, cumpridas: semanas.filter(s => D.prefs.goal > 0 && s.n >= D.prefs.goal).length,
    falou: [...new Set(cs.map(i => i.person))].map(id => acha(D, 'people', id)).filter(Boolean),
    atraso: pessoas(D).filter(p => saude(p, hoje) === 3).sort((x, y) => urgencia(y, hoje) - urgencia(x, hoje)),
    mesSeguinte: seg, anos: D.t.people.filter(p => p.bmonth === seg && temAnos(p)).sort((x, y) => x.bday - y.bday) };
}
/** Modelos para a pessoa: primeiro os do tamanho preferido, no fim os já enviados. */
function modelosPara(D, p, tipo, idade, sorte = Math.random) {
  const usados = new Set(D.t.interactions.filter(i => i.person === p.id && i.template > 0).map(i => i.template));
  const baralhar = l => l.map(x => [sorte(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const l = D.t.templates.filter(t => t.type === tipo && (idade > 0 || !t.text.includes('{idade}')));
  const novos = l.filter(t => !usados.has(t.id));
  return [...baralhar(novos.filter(t => t.size === (p.long_msg ? 1 : 0))), ...baralhar(novos.filter(t => t.size !== (p.long_msg ? 1 : 0))), ...l.filter(t => usados.has(t.id))];
}
function reporModelos(D) {
  const ja = new Set(D.t.templates.map(t => t.text)), faltam = MODELOS.filter(m => !ja.has(m[2]));
  for (const [type, size, text] of faltam) guardar(D, 'templates', { id: 0, type, size, text, builtin: 1 });
  return faltam.length;
}

// ------------------------------------------------------------------ Calendário do iPhone (.ics)
// Uma app web não consegue marcar avisos no iPhone sem um servidor: quem avisa é o Calendário, com alarmes nos eventos.

const escIcs = s => String(s).replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
/** Dobra as linhas a 75 octetos (RFC 5545), sem partir carateres. */
function dobrarIcs(l) {
  const enc = new TextEncoder();
  let out = '', n = 0;
  for (const c of l) {
    const b = enc.encode(c).length;
    if (n + b > 74) { out += '\r\n '; n = 1; }
    out += c; n += b;
  }
  return out;
}
const horaIcs = t => { const x = new Date(t); return x.getFullYear() + p2(x.getMonth() + 1) + p2(x.getDate()) + 'T' + p2(x.getHours()) + p2(x.getMinutes()) + '00'; };
const utcIcs = t => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const FIM_FEV = 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1';

function regra(r) {
  const x = new Date(r.due_at), d = x.getDate(), n = Math.max(1, r.n), a = n > 1 ? ';INTERVAL=' + n : '';
  if (r.unit === 1) return 'FREQ=DAILY' + a;
  if (r.unit === 2) return 'FREQ=WEEKLY' + a;
  if (r.unit === 4) return x.getMonth() === 1 && d === 29 ? FIM_FEV + a : 'FREQ=YEARLY' + a;
  // Dias 29 a 31: nos meses curtos passa para o último dia, como na app.
  return 'FREQ=MONTHLY' + a + (d > 28 ? ';BYMONTHDAY=' + Array.from({ length: d - 27 }, (_, i) => 28 + i).join(',') + ';BYSETPOS=-1' : '');
}

/** Tudo o que deve estar no Calendário: [{chave, titulo, inicio, regra, avisos: [dias antes], marca}]. */
function eventos(D, agora) {
  const out = [], hoje = diaMs(agora), manha = D.prefs.morning;
  const junta = e => { e.marca = [e.titulo, e.regra || horaIcs(e.inicio), e.regra ? horaIcs(e.inicio).slice(4) : '', e.avisos.join('/')].join('|'); out.push(e); };
  if (D.t.people.length && D.prefs.olhar > 0) {
    // Primeira data com o dia da semana certo (o evento tem de começar num dia da regra).
    const dias = D.prefs.olhar === 1 ? null : D.prefs.olhar === 2 ? [1, 4] : [1];
    let d = hoje + 1;
    while (dias && !dias.includes(new Date(d * DIA).getUTCDay())) d++;
    const r = dias ? 'FREQ=WEEKLY;BYDAY=' + dias.map(x => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][x]).join(',') : 'FREQ=DAILY';
    const e = { chave: 'olhar', titulo: 'Círculo: com quem vai falar hoje?', inicio: em(d, manha), regra: r, avisos: [0] };
    e.marca = r + '|' + manha;
    out.push(e);
  }
  for (const p of pessoas(D)) {
    const avisos = [...(p.bday_on_day ? [0] : []), ...(p.bday_before > 0 ? [p.bday_before] : [])];
    if (!temAnos(p) || !avisos.length) continue;
    const e = { chave: 'anos-' + p.id, titulo: '🎂 Aniversário de ' + p.name, inicio: em(proximosAnos(p, hoje), manha),
      regra: p.bmonth === 2 && p.bday === 29 ? FIM_FEV : 'FREQ=YEARLY', avisos };
    e.marca = [p.name, p.bmonth, p.bday, manha, avisos.join('/')].join('|');
    out.push(e);
  }
  for (const r of lembretes(D)) {
    if (gerido(r) || (r.kind === ONCE && r.due_at <= agora)) continue;
    const p = acha(D, 'people', r.person);
    const e = { chave: 'lembrete-' + r.id, titulo: primeiro(p) + ' · ' + r.text, inicio: r.due_at, avisos: [0] };
    if (r.kind === REPEAT) e.regra = regra(r);
    if (r.kind === BIRTHDAY) e.regra = p.bmonth === 2 && p.bday === 29 && !r.offset_days ? FIM_FEV : regra({ ...r, unit: 4, n: 1 });
    if (r.kind === BIRTHDAY) e.marca = [e.titulo, p.bmonth, p.bday, r.offset_days, minutos(r.due_at)].join('|');
    // Um recorrente já concluído passa para a data seguinte, mas o evento do Calendário é o mesmo.
    else if (r.kind === REPEAT) e.marca = [e.titulo, e.regra, minutos(r.due_at), r.unit === 2 ? new Date(r.due_at).getDay() : r.unit === 3 ? new Date(r.due_at).getDate() : r.unit === 4 ? horaIcs(r.due_at).slice(4, 8) : ''].join('|');
    if (e.marca) out.push(e); else junta(e);
  }
  return out;
}
/** Eventos por pôr no Calendário (novos ou mudados desde a última vez); "mudou" = já lá está uma versão antiga. */
const porCalendario = (D, agora) => eventos(D, agora).filter(e => D.prefs.calendario[e.chave] !== e.marca)
  .map(e => ({ ...e, mudou: e.chave in D.prefs.calendario }));
function marcarCalendario(D, lista) { for (const e of lista) D.prefs.calendario[e.chave] = e.marca; }

function ics(lista, url, agora) {
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Circulo//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of lista) {
    // Horas "flutuantes" (sem fuso): às 9:00 são 9:00 onde o telemóvel estiver.
    l.push('BEGIN:VEVENT', 'UID:' + e.chave + '@circulo', 'DTSTAMP:' + utcIcs(agora), 'SEQUENCE:' + Math.floor(agora / 60000),
      'DTSTART:' + horaIcs(e.inicio), 'DTEND:' + horaIcs(e.inicio + 15 * 60000), 'SUMMARY:' + escIcs(e.titulo), 'TRANSP:TRANSPARENT');
    if (e.regra) l.push('RRULE:' + e.regra);
    if (url) l.push('URL:' + url);
    for (const d of e.avisos) l.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + escIcs(e.titulo), 'TRIGGER:' + (d ? '-P' + d + 'D' : 'PT0S'), 'END:VALARM');
    l.push('END:VEVENT');
  }
  l.push('END:VCALENDAR');
  return l.map(dobrarIcs).join('\r\n') + '\r\n';
}

// ------------------------------------------------------------------ Cópia de segurança (formato da app Android)

function exportar(D, fotos, agora) {
  const tables = {};
  for (const n of TABELAS) tables[n] = D.t[n].map(l => Object.fromEntries(Object.entries(l).filter(([, v]) => v !== null && v !== undefined)));
  const { calendario, pendente, ...prefs } = D.prefs;
  return JSON.stringify({ app: 'relacoes', version: 1, exported: agora, tables, photos: fotos || {}, prefs });
}

const TEXTO = { people: ['name', 'photo', 'phone', 'email', 'notes', 'likes', 'avoid', 'nickname'], groups_: ['name'], interactions: ['note', 'message'],
  reminders: ['text'], templates: ['text'], gifts: ['text'] };
const NUMERO = { people: { id: 0, bmonth: 0, bday: 0, byear: 0, every: 0, bday_on_day: 1, bday_before: 0, long_msg: 0, tone: 0, created: 0, last_at: 0, last_medium: -1 },
  groups_: { id: 0, color: 0, sort: 0 }, person_groups: { person: 0, grp: 0 },
  interactions: { id: 0, person: 0, at: 0, medium: 8, template: 0, by_me: 1 },
  reminders: { id: 0, person: 0, kind: 0, auto: 0, due_at: 0, unit: 3, n: 1, offset_days: 0, nag: 0, next_at: null, done: 0, done_at: 0, notified: 0, alarm: 0 },
  templates: { id: 0, type: 0, size: 0, builtin: 0 }, relations: { id: 0, person: 0, other: 0, kind: 0 }, gifts: { id: 0, person: 0, done: 0, created: 0 } };

/** Lê uma cópia (do Android ou do iPhone). Só aceita as colunas conhecidas. Devolve {D, fotos}. */
function importar(json, prefsAtuais) {
  let c;
  try { c = JSON.parse(json); } catch { throw new Error('O ficheiro não é uma cópia desta app.'); }
  if (!c || c.app !== 'relacoes' || !c.tables) throw new Error('O ficheiro não é uma cópia desta app.');
  const D = { t: {}, prefs: { ...prefsNovas(), ...prefsAtuais, calendario: {}, pendente: null } };
  for (const n of TABELAS) {
    if (c.tables[n] !== undefined && !Array.isArray(c.tables[n])) throw new Error('A cópia está danificada.');
    D.t[n] = (c.tables[n] || []).filter(l => l && typeof l === 'object').map(l => {
      const o = {};
      for (const [k, d] of Object.entries(NUMERO[n])) o[k] = l[k] !== null && l[k] !== '' && Number.isFinite(Number(l[k])) ? Number(l[k]) : d;
      for (const k of TEXTO[n] || []) o[k] = typeof l[k] === 'string' ? l[k] : l[k] == null ? '' : String(l[k]);
      if (n === 'reminders' && o.next_at > 8e15) o.next_at = null; // Long.MAX_VALUE do Android = nenhuma
      if (n === 'people' && !o.created) o.created = c.exported || Date.now();
      if (n === 'interactions' && !MEIOS[o.medium]) o.medium = OUTRO;
      return o;
    });
  }
  const pr = c.prefs && typeof c.prefs === 'object' ? c.prefs : {};
  for (const k of ['theme', 'morning', 'suggest_n', 'goal', 'def_every', 'def_bday_before', 'olhar']) if (Number.isInteger(pr[k]) && pr[k] >= 0 && pr[k] < 1440) D.prefs[k] = pr[k];
  const fotos = {};
  for (const [k, v] of Object.entries(c.photos || {})) {
    const b = String(v).replace(/\s/g, '');
    if (/^[\w.-]+$/.test(k) && /^[A-Za-z0-9+/]+=*$/.test(b)) fotos[k] = b;
  }
  return { D, fotos };
}

// ------------------------------------------------------------------ Contactos (.vcf)

function qp(s) {
  const b = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(s.substr(i + 1, 2))) { b.push(parseInt(s.substr(i + 1, 2), 16)); i += 2; }
    else b.push(...new TextEncoder().encode(s[i]));
  }
  return new TextDecoder().decode(new Uint8Array(b));
}
const limpaV = s => s.replace(/\\n/gi, ' ').replace(/\\([,;:\\])/g, '$1').trim();
/** Lê um ficheiro de contactos: [{name, phone, email, bday, bmonth, byear, foto}]. */
function lerVcf(texto) {
  const linhas = texto.replace(/=\r?\n/g, '').replace(/\r?\n[ \t]/g, '').split(/\r?\n/), out = [];
  let c = null;
  for (const l of linhas) {
    if (/^BEGIN:VCARD/i.test(l)) { c = { name: '', phone: '', email: '', bday: 0, bmonth: 0, byear: 0, foto: '' }; continue; }
    if (!c) continue;
    if (/^END:VCARD/i.test(l)) {
      c.name = c.name || c.n || c.org || '';
      if (c.name) { const { n, org, movel, ...x } = c; out.push(x); }
      c = null; continue;
    }
    const m = /^(?:[\w-]+\.)?([\w-]+)((?:;(?:"[^"]*"|[^":;])*)*):(.*)$/.exec(l);
    if (!m) continue;
    const nome = m[1].toUpperCase(), par = m[2].toUpperCase(), bruto = /QUOTED-PRINTABLE/.test(par) ? qp(m[3]) : m[3], v = limpaV(bruto);
    if (nome === 'FN') c.name = v;
    else if (nome === 'N') { const x = bruto.split(/(?<!\\);/).map(limpaV); c.n = [x[1], x[2], x[0]].filter(Boolean).join(' '); }
    else if (nome === 'ORG') c.org = limpaV(bruto.split(/(?<!\\);/)[0]);
    else if (nome === 'TEL' && v) {
      // Fica o primeiro número, mas um telemóvel ganha a um fixo.
      const movel = /CELL|IPHONE|MOBILE/.test(par);
      if (!c.phone || (movel && !c.movel)) { c.phone = v.replace(/^tel:/i, ''); c.movel = movel; }
    } else if (nome === 'EMAIL' && !c.email) c.email = v;
    else if (nome === 'BDAY') {
      const b = /^(\d{4}|--)-?(\d\d)-?(\d\d)/.exec(v);
      if (b && +b[2] >= 1 && +b[2] <= 12 && +b[3] >= 1 && +b[3] <= 31) {
        c.bmonth = +b[2]; c.bday = +b[3];
        c.byear = b[1] === '--' || +b[1] < 1900 ? 0 : +b[1]; // o iPhone usa 1604 quando não há ano
      }
    } else if (nome === 'PHOTO') {
      const d = /^data:[^,]*;base64,(.*)$/i.exec(bruto), b = (d ? d[1] : /ENCODING=(B|BASE64)\b/.test(par) ? bruto : '').replace(/\s/g, '');
      if (/^[A-Za-z0-9+/]+=*$/.test(b)) c.foto = b;
    }
  }
  return out.sort((a, b) => comparar(a.name, b.name));
}
/** Pessoa já existente com o mesmo telefone ou o mesmo nome. */
function jaExiste(D, c) {
  const k = chaveTel(c.phone), n = dobrar(c.name);
  return D.t.people.some(p => (k && chaveTel(p.phone) === k) || dobrar(p.name) === n);
}

const api = { DIA, MESES, EVERY, EVERY_N, MEIOS, CALL, SMS, WHATSAPP, EMAIL, OUTRO, RELACOES, CORES, TIPOS, TAMANHOS, MODELOS, ONCE, REPEAT, KEEP, BIRTHDAY,
  A_FOLLOW, TABELAS, diaDe, diaMs, amd, diasMes, em, minutos, hm, lerHm, iso, lerIso, ha, daqui, data, quando, nomeFreq, temAnos, textoAnos, primeiro, chamar,
  iniciais, dobrar, digitos, numeroWa, proximosAnos, idadeEm, prazoAnos, prazoContacto, diasSem, saude, preencher, dadosNovos, pessoaNova, lembreteNovo, acha,
  guardar, tirar, pessoas, grupos, gruposDe, historico, lembretes, corDe, css, gerido, porGrupos, apagarPessoa, ligar, desligar, sincronizar, apagarContacto,
  contactou, somar, proximaVez, feito, repete, sugestoes, aniversarios, semana, inicioSemana, meta, resumo, modelosPara, reporModelos, regra, eventos,
  porCalendario, marcarCalendario, ics, exportar, importar, lerVcf, jaExiste };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.N = api;
})(typeof self !== 'undefined' ? self : this);
