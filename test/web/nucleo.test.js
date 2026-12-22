process.env.TZ = 'Europe/Lisbon';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const N = require('../../docs/nucleo.js');
const ok = assert.ok, eq = assert.equal;
const T = (a, m, d, h = 12, mi = 0) => new Date(a, m - 1, d, h, mi).getTime();
const AGORA = T(2026, 11, 19);
function base(pessoa = {}, agora = AGORA) {
  const D = N.dadosNovos();
  const p = N.guardar(D, 'people', { ...N.pessoaNova(D.prefs), name: 'Ana Costa', created: agora, ...pessoa });
  N.sincronizar(D, p, true, agora);
  return { D, p };
}
const auto = (D, a) => D.t.reminders.find(r => r.auto === a);

test('datas: 29/02, mudança de hora e fim do mês', () => {
  for (let d = -1000; d < 30000; d += 37) { const [a, m, x] = N.amd(d); eq(N.diaDe(a, m, x), d); }
  const p = { bmonth: 2, bday: 29, byear: 2000 };
  eq(N.proximosAnos(p, N.diaDe(2026, 2, 20)), N.diaDe(2026, 2, 28));
  eq(N.diaMs(N.prazoAnos(p, 7, N.diaDe(2026, 2, 20), 540)), N.diaDe(2026, 2, 21));
  eq(N.diaMs(N.prazoAnos(p, 7, N.diaDe(2026, 2, 22), 540)), N.diaDe(2027, 2, 21));
  eq(N.diaMs(N.prazoAnos(p, 0, N.diaDe(2028, 2, 29), 540)), N.diaDe(2028, 2, 29));
  eq(N.minutos(N.em(N.diaDe(2026, 3, 29), 540)), 540);
  eq(N.diaMs(N.somar(T(2026, 1, 31), 3, 1)), N.diaDe(2026, 2, 28));
  ok(N.proximaVez({ due_at: T(2026, 1, 31), unit: 3, n: 1 }, T(2026, 5, 10)) > T(2026, 5, 10));
});

test('saúde da relação', () => {
  const p = { every: 30, last_at: T(2026, 1, 1), created: T(2025, 1, 1) }, h = N.diaDe(2026, 1, 1);
  eq(N.saude(p, h + 10), 1); eq(N.saude(p, h + 23), 2); eq(N.saude(p, h + 30), 3);
  eq(N.saude({ ...p, every: 0 }, h + 500), 0);
  eq(N.saude({ ...p, last_at: 0 }, N.diaDe(2025, 1, 31)), 3);
});

test('semanas e séries da meta', () => {
  const s = (m, d) => N.semana(N.diaDe(2026, m, d));
  eq(s(11, 16), s(11, 22)); ok(s(11, 22) !== s(11, 23));
  eq(N.inicioSemana(s(11, 19)), N.diaDe(2026, 11, 16));
  const D = N.dadosNovos(); D.prefs.goal = 3;
  const c = (person, dias) => D.t.interactions.push({ id: D.t.interactions.length + 1, person, at: AGORA - dias * N.DIA });
  for (let w = 1; w <= 3; w++) for (let i = 0; i < 3; i++) c(i, 7 * w);
  c(1, 28);
  assert.deepEqual(N.meta(D, AGORA), { feitas: 0, meta: 3, serie: 3 });
  c(5, 0); c(6, 0); c(7, 0); c(7, 0);
  assert.deepEqual(N.meta(D, AGORA), { feitas: 3, meta: 3, serie: 4 });
});

test('mensagens: variáveis e modelos já usados no fim', () => {
  const p = { id: 1, name: 'Ana Maria Silva', nickname: '', long_msg: 0 };
  eq(N.preencher('Parabéns, {primeiro_nome}! {idade} anos', p, 30), 'Parabéns, Ana! 30 anos');
  eq(N.preencher('Olá {primeiro_nome}!', { ...p, nickname: 'Aninhas' }, 0), 'Olá Aninhas!');
  const D = N.dadosNovos();
  D.t.interactions.push({ id: 1, person: 1, at: 1, template: 1 });
  const l = N.modelosPara(D, p, 0, 0);
  eq(l[l.length - 1].id, 1); eq(l[0].size, 0); ok(l.every(t => !t.text.includes('{idade}')));
});

test('os modelos são os mesmos da app Android', () => {
  const java = fs.readFileSync(path.join(__dirname, '../../src/pt/relacoes/core/Template.java'), 'utf8');
  const l = [...java.matchAll(/^\s*\{(BIRTHDAY|MISS|PRO), (SHORT|LONG), "(.*)"\},$/gm)].map(m => [['BIRTHDAY', 'MISS', 'PRO'].indexOf(m[1]), m[2] === 'LONG' ? 1 : 0, m[3]]);
  assert.deepEqual(N.MODELOS, l);
});

test('as colunas são as mesmas da base de dados do Android', () => {
  const java = fs.readFileSync(path.join(__dirname, '../../src/pt/relacoes/data/Db.java'), 'utf8').replace(/"\s*\n?\s*\+ "/g, '');
  const { D, p } = base({ bmonth: 5, bday: 3 });
  N.ligar(D, p.id, 99, 2); N.porGrupos(D, p.id, [1]); N.contactou(D, { person: p.id }, 0, 0, AGORA);
  N.guardar(D, 'gifts', { id: 0, person: 1, text: 'x', done: 0, created: 1 });
  const lida = N.importar(N.exportar(D, {}, AGORA)).D;
  for (const n of N.TABELAS) {
    const sql = new RegExp(`CREATE TABLE ${n} \\((.*?)\\)"\\)`).exec(java)[1];
    const cols = sql.replace(/, PRIMARY KEY.*/, '').split(',').map(s => s.trim().split(' ')[0]).sort();
    assert.deepEqual(Object.keys(lida.t[n][0]).sort(), cols, n);
  }
});

test('contacto recalcula o prazo e fecha os follow-ups', () => {
  const { D, p } = base();
  eq(N.diaMs(auto(D, 1).due_at), N.diaMs(AGORA) + 30);
  N.contactou(D, { person: p.id, at: AGORA - 5 * N.DIA, medium: 0 }, 0, 0, AGORA);
  eq(N.diaMs(auto(D, 1).due_at), N.diaMs(AGORA) + 25); eq(p.last_medium, 0);
  N.contactou(D, { person: p.id, medium: 2, message: 'Olá' }, 0, 3, AGORA);
  const f = auto(D, 4);
  eq(N.diaMs(f.due_at), N.diaMs(AGORA) + 3); ok(f.text.includes('à mensagem'));
  N.contactou(D, { person: p.id, by_me: 0 }, 0, 0, AGORA + N.DIA);
  eq(f.done, 1);
  N.apagarContacto(D, 3, AGORA); N.apagarContacto(D, 2, AGORA);
  eq(N.diaMs(p.last_at), N.diaMs(AGORA) - 5);
});

test('aniversário: avisos automáticos, feito e mudar a data', () => {
  const { D, p } = base({ bmonth: 12, bday: 25, byear: 1990 });
  const dia = auto(D, 2), antes = auto(D, 3);
  eq(N.diaMs(dia.due_at), N.diaDe(2026, 12, 25)); eq(N.diaMs(antes.due_at), N.diaDe(2026, 12, 22));
  N.feito(D, dia.id, T(2026, 12, 25)); eq(N.diaMs(dia.due_at), N.diaDe(2027, 12, 25)); eq(dia.done, 0);
  const extra = N.guardar(D, 'reminders', N.lembreteNovo({ person: p.id, kind: 3, text: 'Prenda', offset_days: 7, due_at: T(2026, 12, 18, 10, 30) }));
  p.bday = 20; N.sincronizar(D, p, true, AGORA);
  eq(N.diaMs(extra.due_at), N.diaDe(2026, 12, 13)); eq(N.minutos(extra.due_at), 630);
  p.bmonth = p.bday = 0; N.sincronizar(D, p, true, AGORA);
  eq(D.t.reminders.filter(r => r.kind === 3).length, 0);
});

test('feito: único fecha, recorrente avança, manter contacto regista', () => {
  const { D, p } = base();
  const u = N.guardar(D, 'reminders', N.lembreteNovo({ person: p.id, due_at: AGORA }));
  const r = N.guardar(D, 'reminders', N.lembreteNovo({ person: p.id, kind: 1, unit: 2, n: 2, due_at: AGORA }));
  N.feito(D, u.id, AGORA); eq(u.done, 1);
  N.feito(D, r.id, AGORA); eq(N.diaMs(r.due_at), N.diaMs(AGORA) + 14);
  N.feito(D, auto(D, 1).id, AGORA); eq(D.t.interactions.length, 1);
});

test('ligações nos dois sentidos e apagar uma pessoa', () => {
  const { D, p } = base();
  const o = N.guardar(D, 'people', { ...N.pessoaNova(D.prefs), name: 'Rui', created: AGORA });
  N.ligar(D, p.id, o.id, 2); N.ligar(D, p.id, o.id, 2);
  eq(D.t.relations.length, 2); eq(D.t.relations.find(r => r.person === o.id).kind, 3);
  N.apagarPessoa(D, p.id);
  eq(D.t.relations.length, 0); eq(D.t.people.length, 1); eq(D.t.reminders.length, 0);
});

test('calendário: eventos, repetições e linhas dobradas', () => {
  const { D, p } = base({ name: 'Ângela, a do 3.º; 🎉 ' + 'x'.repeat(80), bmonth: 2, bday: 29 });
  N.guardar(D, 'reminders', N.lembreteNovo({ person: p.id, text: 'Renda', kind: 1, unit: 3, due_at: T(2027, 1, 31, 10) }));
  N.guardar(D, 'reminders', N.lembreteNovo({ person: p.id, text: 'Passado', due_at: AGORA - 1000 }));
  const l = N.eventos(D, AGORA);
  assert.deepEqual(l.map(e => e.chave), ['olhar', 'anos-1', 'lembrete-4']);
  ok([1, 4].includes(new Date(l[0].inicio).getDay()));
  const t = N.ics(l, 'https://exemplo.pt/', AGORA);
  ok(t.split('\r\n').every(x => Buffer.byteLength(x) <= 75));
  const junto = t.replace(/\r\n /g, '');
  ok(junto.includes('SUMMARY:🎂 Aniversário de Ângela\\, a do 3.º\\; 🎉'));
  ok(junto.includes('RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1'));
  ok(junto.includes('RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1'));
  ok(junto.includes('DTSTART:20270228T090000')); ok(junto.includes('TRIGGER:-P3D')); ok(junto.includes('TRIGGER:PT0S'));
});

test('calendário: só pede o que é novo ou mudou', () => {
  const { D, p } = base({ bmonth: 11, bday: 20 });
  const r = N.guardar(D, 'reminders', N.lembreteNovo({ person: p.id, text: 'Café', kind: 1, unit: 2, due_at: AGORA + 1000 }));
  N.marcarCalendario(D, N.porCalendario(D, AGORA));
  eq(N.porCalendario(D, AGORA).length, 0);
  // Passar do dia de anos, concluir o recorrente ou registar contactos não muda o Calendário.
  N.feito(D, r.id, AGORA + 2000); N.contactou(D, { person: p.id }, 0, 0, AGORA);
  eq(N.porCalendario(D, AGORA + 3 * N.DIA).length, 0);
  p.bday = 21; N.sincronizar(D, p, true, AGORA);
  const l = N.porCalendario(D, AGORA);
  eq(l.length, 1); eq(l[0].mudou, true);
});

test('cópia: ida e volta e cópia do Android', () => {
  const { D } = base({ bmonth: 1, bday: 2 });
  const v = N.importar(N.exportar(D, { 'p1.jpg': 'AAAA', '../x': 'AAAA', 'm.jpg': '"><script>' }, AGORA));
  assert.deepEqual(v.D.t, D.t); assert.deepEqual(v.fotos, { 'p1.jpg': 'AAAA' });
  const a = N.importar('{"app":"relacoes","version":1,"exported":5,"tables":{"people":[{"id":3,"name":"Zé","created":10}],"reminders":[{"id":1,"person":3,"kind":0,"due_at":5,"next_at":9223372036854775807}]},"photos":{}}');
  eq(a.D.t.people[0].last_medium, -1); eq(a.D.t.people[0].bday_on_day, 1); eq(a.D.t.reminders[0].next_at, null);
  ok(!N.exportar(a.D, {}, 1).includes('next_at'));
  assert.throws(() => N.importar('{"app":"outra"}')); assert.throws(() => N.importar('lixo'));
});

test('contactos .vcf do iPhone', () => {
  const l = N.lerVcf(['BEGIN:VCARD', 'VERSION:3.0', 'N:Costa;Ana;;;', 'FN:Ana Costa', 'TEL;type=HOME;type=VOICE:21 000 00 00', 'TEL;type=CELL;type=pref:+351 912 345 678',
    'item1.EMAIL;type=INTERNET:ana@exemplo.pt', 'item1.X-ABLabel:x', 'BDAY;X-APPLE-OMIT-YEAR=1604:1604-05-03', 'PHOTO;ENCODING=b;TYPE=JPEG:AAAA', ' BBBB', 'END:VCARD',
    'BEGIN:VCARD', 'VERSION:2.1', 'N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=C3=81lvares;Jos=C3=A9;;;', 'BDAY:1980-12-01', 'END:VCARD',
    'BEGIN:VCARD', 'TEL:123', 'END:VCARD'].join('\r\n'));
  eq(l.length, 2);
  assert.deepEqual(l[0], { name: 'Ana Costa', phone: '+351 912 345 678', email: 'ana@exemplo.pt', bday: 3, bmonth: 5, byear: 0, foto: 'AAAABBBB' });
  eq(l[1].name, 'José Álvares'); eq(l[1].byear, 1980);
  const { D } = base({ phone: '912345678', name: 'Outra' });
  ok(N.jaExiste(D, l[0])); ok(!N.jaExiste(D, l[1]));
  eq(N.numeroWa('912 345 678'), '351912345678'); eq(N.numeroWa('+44 20'), '4420');
});

test('resumo do mês', () => {
  const { D, p } = base({ bmonth: 12, bday: 5 });
  N.contactou(D, { person: p.id }, 0, 0, AGORA);
  const r = N.resumo(D, 2026, 11, AGORA);
  eq(r.contactos, 1); eq(r.falou.length, 1); eq(r.anos.length, 1); eq(r.mesSeguinte, 12); eq(r.semanas.reduce((s, x) => s + x.n, 0), 1);
});
