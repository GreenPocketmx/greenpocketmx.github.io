{
/* GreenPocket, página de diseño. Los datos llegan en los JSON que están junto a esta página.
   Aquí solo se dibuja: los pronósticos los calculan los motores de las tareas diarias. */
const AJUSTES = {
  carpeta: '',
  zona: 'America/Mexico_City',
  ligas: { nba: 'NBA', nfl: 'NFL', futbol: 'Fútbol' },
  // orden en que salen las ligas de fútbol
  orden: ['mex.1', 'uefa.champions', 'eng.1', 'esp.1', 'ksa.1', 'ita.1', 'ger.1', 'fra.1', 'por.1', 'uefa.europa', 'ned.1', 'eng.2', 'tur.1', 'sco.1', 'bel.1', 'gre.1', 'bra.1', 'arg.1'],
  // a dónde apunta el punto de la escena, en % de la imagen: celular y computadora
  pin: { nba: [60, 50.3], nfl: [57, 52], futbol: [64, 50.5] },
  pinAncho: { nba: [60.5, 66], nfl: [55.5, 55], futbol: [59, 60] },
};

const $ = i => document.getElementById(i);
const E = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const mo = n => (n < 0 ? '−' : '+') + Math.abs(Math.round(n)).toLocaleString('es-MX', { useGrouping: 'min2' });
const pc = x => Math.round(x * 100) + ' %';
const pct = e => (sg(+(e * 100).toFixed(1)) || 0) + ' %';
const un = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
const d1 = v => (+v).toFixed(1).replace(/\.0$/, '');
const may = t => String(t ?? '').replace(/^./, c => c.toUpperCase());
const punto = t => { t = String(t ?? '').trim(); return t && !/[.!?]$/.test(t) ? t + '.' : t; };
const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a.at(-1);
const paga = o => o > 0 ? o / 100 : 100 / -o;
const justo = p => p >= .5 ? Math.round(-100 * p / (1 - p)) : Math.round(100 * (1 - p) / p);
const media = A => A.length ? A.reduce((a, v) => a + v, 0) / A.length : null;
const mem = { get: k => { try { return localStorage.getItem('gp-' + k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem('gp-' + k, v); } catch {} } };
const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: AJUSTES.zona });
const sello = (f, t) => Date.parse(f + 'T' + t.padStart(5, '0') + ':00-06:00');
const fch = f => { const h = hoy(), d = Math.round((new Date(f + 'T12:00') - new Date(h + 'T12:00')) / 864e5); return d == 0 ? 'hoy' : d == 1 ? 'mañana' : new Date(f + 'T12:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric' }).replace(',', ''); };
const fecha = f => new Date(f + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });
// momio americano (−115) o decimal (1.87); devuelve lo que paga por unidad
const pag = t => { const n = parseFloat(String(t ?? '').replace('−', '-').replace(',', '.')); return Math.abs(n) >= 100 ? paga(n) : n > 1 && n < 50 ? n - 1 : null; };
const get = async p => { const r = await fetch(AJUSTES.carpeta + p, { cache: 'no-store' }); if (!r.ok) throw Error(p + ' ' + r.status); return r.json(); };

const I = {
  nba: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17M3.500 12h17M6 6c3.200 3 3.200 9 0 12M18 6c-3.200 3-3.200 9 0 12"/>',
  nfl: '<path d="M4 20C2.500 11 11 2.500 20 4c1.500 9-7 17.500-16 16zM9 15l6-6"/>',
  futbol: '<circle cx="12" cy="12" r="8.500"/><path d="M12 8.500l3.400 2.500-1.300 4H9.900l-1.300-4zM12 8.500V3.700M15.400 11l4.600-1.500M14.100 15l2.900 3.900M9.900 15L7 18.900M8.600 11L4 9.500"/>',
  duda: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 12.300l2.400 2.400 4.800-5"/>',
  marcador: '<rect x="3.500" y="6" width="17" height="12" rx="2"/><path d="M12 6v12M7.800 10v4M16.200 10v4"/>',
  paga: '<path d="M4 8.500V6h16v2.500a3.500 3.500 0 0 0 0 7V18H4v-2.500a3.500 3.500 0 0 0 0-7zM14 6v2M14 11v2M14 16v2"/>',
  mas: '<path d="M4 7h16M4 12h16M4 17h10"/>', llegan: '<path d="M5 20V11M12 20V4M19 20v-6"/>', sigue: '<path d="M9 5l7 7-7 7"/>',
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

/* ---------- estado ---------- */
const DIA = {};                       // días de NBA y NFL ya leídos
let IDX = [], VIVO = {}, CIERRE = {}, CUARTOS = {}, HIST = [], PARLEYS = [], F = null, FE = null, ZO = null;
let liga = 'nba', sel = {}, lgf = '', juegos = [], j = null;   // sel: día elegido en cada liga
let fig = '', mk = '', todos = false, kc = 'todos', cf = '', bol = {}, lider = '', lz = 0;
const ANCHO = matchMedia('(min-width:900px)');
let manual = false, cuenta = 0;

/* ---------- lectura de los datos: cada juego queda con la misma forma ---------- */
const X = r => r.ctx || {}, cal = r => (r.casas || []).find(x => x.c == 'Caliente');
// la línea suelta del juego solo es de Caliente cuando el día todavía no compara casas
const linea = r => cal(r) || (r.stale || r.casas?.length ? {} : r);
const ventaja = (p, o) => o == null ? null : p * paga(o) - (1 - p);
const viva = r => r.pick && !r.pick.cancelada;
const vivoDe = r => VIVO.j?.[r.lg + '|' + r.h];
const usa = (r, f) => {
  const casa = r.ph >= .5, p = casa ? r.ph : 1 - r.ph, x = linea(r), o = casa ? x.mlh : x.mla, v = VIVO.fecha == f ? vivoDe(r) : null, dos = a => casa ? [a[1], a[0]] : [a[0], a[1]];
  const kp = x.p, us = (r.casas || []).filter(c => c.c != 'Caliente' && c.mlh != null), mejor = k => us.length ? us.reduce((a, b) => paga(b[k]) > paga(a[k]) ? b : a)[k] : null, op = [];
  // Playdoit va aparte de "casas"; si su hándicap es otro, se guarda en "otra" como [línea, momio]
  const y = r.playdoit, pon = (n, p, c, m, ext, d, dl) => op.push({ n, p, justo: justo(p), ...(d != null && dl !== undefined && dl !== ext.l ? { otra: [dl, d] } : {}), paga: { Caliente: c ?? null, ...(y ? { Playdoit: d != null && (dl === undefined || dl === ext.l) ? d : null } : {}), ...(us.length ? { 'Mejor de EE. UU.': m } : {}) }, ev: ventaja(p, c), ...ext });
  for (const h of casa ? [1, 0] : [0, 1]) pon((h ? r.hn : r.an) + ' a ganar', kp ? kp[h] : h ? r.ph : 1 - r.ph, h ? x.mlh : x.mla, mejor(h ? 'mlh' : 'mla'), { k: h, t: h ? r.hn : r.an, l: null }, h ? y?.mlh : y?.mla);
  if (kp && x.sp != null) for (const h of casa ? [1, 0] : [0, 1]) pon(`${h ? r.hn : r.an} ${sg(h ? x.sp : -x.sp) || 0}`, kp[2 + h], h ? x.oh : x.oa, null, { k: 2 + h, t: h ? r.hn : r.an, l: h ? x.sp : -x.sp }, h ? y?.oh : y?.oa, y?.sp == null ? undefined : h ? y.sp : -y.sp);
  return { tipo: 'us', id: f + '|' + r.lg + '|' + r.h, r, fecha: f, hora: r.t, ts: sello(f, r.t), gana: casa ? r.hn : r.an, contra: casa ? r.an : r.hn, casa, p, empate: null,
    marcador: dos([r.sa, r.sh]), paga: o ?? null, ev: ventaja(p, o), llegan: r.rec ? dos(r.rec) : ['', ''], final: r.final ? dos(r.final) : v?.fin ? dos(v.m) : null, va: v && !v.fin && !r.final ? dos(v.m) : null,
    curva: casa ? r.hist : [...r.hist].reverse(), opciones: op, liga: r.lg };
};
const NOM = { 1: x => x.h + ' gana', X: () => 'Empate', 2: x => x.a + ' gana', '1X': x => x.h + ' o empate', X2: x => x.a + ' o empate', DNB1: x => x.h + ', sin empate', DNB2: x => x.a + ', sin empate', BS: () => 'Ambos anotan', BN: () => 'No anotan ambos', HO: x => x.h + ', 2 goles o más', HU: x => x.h + ', 1 gol o menos', AO: x => x.a + ', 2 goles o más', AU: x => x.a + ', 1 gol o menos' };
const nomF = (k, x) => NOM[k] ? NOM[k](x) : (k[0] == 'O' ? 'Más de ' : 'Menos de ') + k.slice(1) + ' goles';
const fut = x => {
  const i = x.p[0] >= x.p[2] ? 0 : 1, p = x.p[2 * i], T = [x.h, x.a], dos = a => a ? [a[i], a[1 - i]] : null, z = x.ls.find(z => z.k == (i ? '2' : '1')), o = z?.o.find(o => o[0] == 'Caliente')?.[1] ?? null;
  const pr = i ? ['2', 'X', '1'] : ['1', 'X', '2'], ls = [...pr.map(k => x.ls.find(z => z.k == k)).filter(Boolean), ...x.ls.filter(z => !pr.includes(z.k)).sort((a, b) => b.ev - a.ev)];
  return { tipo: 'fut', id: x.id, x, i, T: [i, 1 - i], fecha: x.f, hora: x.t, ts: Date.parse(x.u), gana: T[i], contra: T[1 - i], casa: !i, p, empate: x.p[1], marcador: dos(x.m[0]), paga: o, ev: ventaja(p, o),
    llegan: x.pos?.every?.(q => q) ? dos(x.pos).map(q => q[0] + '.º') : ['', ''], final: dos(x.g), va: null, liga: (F.ligas[x.lg] || [x.lg])[0],
    opciones: ls.map(z => ({ n: nomF(z.k, x), p: z.p, justo: z.j, paga: Object.fromEntries(['Caliente', 'Playdoit'].map(c => [c, z.o.find(o => o[0] == c)?.[1] ?? null])), ev: z.ev, f: z.f, z })) };
};
const LG = () => liga.toUpperCase();
const todosF = () => F ? [...(F.ya || []), ...F.j] : [];
// días que se pueden elegir en la liga: [valor, texto]
const opcionesDia = () => {
  const h = hoy();
  if (liga == 'futbol') return [...new Set(todosF().map(x => x.f))].sort().map(f => [f, may(fch(f))]);
  const con = IDX.filter(f => !DIA[f] || DIA[f].juegos.some(r => r.lg == LG())), sig = con.filter(f => f >= h), ant = con.filter(f => f < h).reverse().map(f => [f, 'Anterior: ' + fecha(f)]);
  return liga == 'nfl' ? [...(sig.length ? [['semana', 'Próximos partidos']] : []), ...ant] : [...sig.map(f => [f, may(fch(f))]), ...ant];
};
const arma = async () => {
  const O = opcionesDia(), h = hoy(), activo = f => liga == 'futbol' ? todosF().some(x => x.f == f && Date.parse(x.u) > Date.now()) : DIA[f]?.juegos.some(r => sello(f, r.t) > Date.now() && !r.final);
  if (!O.some(o => o[0] == sel[liga])) sel[liga] = (O.find(o => o[0] == 'semana' || o[0] >= h && activo(o[0])) || O.findLast(o => o[0] >= h) || O[0])?.[0];
  const s = sel[liga];
  if (liga == 'futbol') { const J = todosF().filter(x => x.f == s), L = AJUSTES.orden.filter(l => J.some(x => x.lg == l)); if (!L.includes(lgf)) lgf = ''; juegos = J.filter(x => !lgf || x.lg == lgf).map(fut); }
  else { const D = s == 'semana' ? IDX.filter(f => f >= h) : s ? [s] : []; await Promise.all(D.filter(f => !DIA[f]).map(f => get('dias/' + f + '.json').then(d => DIA[f] = d).catch(() => {}))); juegos = D.flatMap(f => (DIA[f]?.juegos || []).filter(r => r.lg == LG()).map(r => usa(r, f))); }
  juegos.sort((a, b) => !!a.final - !!b.final || b.p - a.p);
  j = juegos.find(g => g.id == j?.id) || juegos[0] || null;
};

/* ---------- veredictos ---------- */
const empezo = g => Date.now() >= g.ts;
const espera = r => (r?.jug || []).some(x => x[2] == 'Improbable');
// las revisiones son cada dos horas: un momio más viejo que eso ya no se da por bueno
const fresco = g => { if (g.tipo == 'fut') return !F.act || Date.now() - Date.parse(F.act.replace(' ', 'T') + ':00-06:00') < 81e5; const a = DIA[g.fecha]?.act; return !a || g.fecha != hoy() || Date.now() - sello(g.fecha, a) < 81e5; };
const ver = e => e == null ? 'Aún no se sabe' : e >= .08 ? 'Dudosa' : e >= .03 ? 'A vigilar' : e >= 0 ? 'Paga lo justo' : 'No conviene';
const verG = (e, g) => e >= .03 && e < .08 && !fresco(g) ? 'Por confirmar' : e >= 0 && g.r && espera(g.r) ? 'Esperar' : ver(e);
const conviene = g => g.final ? 'Ya terminó' : empezo(g) ? 'Ya empezó' : g.r && viva(g.r) ? 'Hay jugada' : g.ev != null && g.ev < 0 ? 'No a este precio' : verG(g.ev, g);
const LC = () => Object.keys(CIERRE).flatMap(f => (CIERRE[f].med?.lc || []).filter(z => z[0] != 'precio').map(z => ({ f, z })));
const prueba = () => { const L = LC(), C = L.map(x => x.z[5]).filter(v => v != null); return L.length < 30 || L.filter(x => x.z[4] > 0).length <= L.length / 2 || C.reduce((a, v) => a + v, 0) <= 0; };
const tam = (e, q) => { const u = Math.max(.25, Math.min(1.5, Math.round(e / q / 6 * 400) / 4)); return prueba() ? 'Tamaño: 0.25 unidades, en prueba.' : `Tamaño: ${u} ${u == 1 ? 'unidad' : 'unidades'}.`; };

/* ---------- piezas ---------- */
const panel = (id, c, t, h) => `<section class="panel vidrio ${c}" id="${id}"><h2>${t}</h2>${h}</section>`;
// las filas son listas de celdas ya escapadas; con más de tres columnas, en celular cada fila se apila
const tabla = (H, R, c = '') => `<table class="t ${c}${H.length > 3 ? ' an' : ''}"><thead><tr>${H.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${R.map(f => { const [a, C] = f.c ? [f.a, f.c] : ['', f]; return `<tr ${a}>${C.map((v, i) => `<td data-l="${E(H[i])}">${v ?? ''}</td>`).join('')}</tr>`; }).join('')}</tbody></table>`;
const nota = t => `<p class="nota">${t}</p>`;
const sub = t => `<h3>${t}</h3>`;
const chico = (a, b) => `${a}<span class="nota">${b}</span>`;
const medida = (t, v, a, m, n = '') => `<div class="dato"><span>${t}${n ? `<span class="nota"> ${n}</span>` : ''}</span><b>${v}</b><div class="eje sin"><i style="width:${Math.min(100, a * 100)}%"></i>${m == null ? '' : `<u style="left:${Math.min(100, m * 100)}%"></u>`}</div></div>`;
const barras = (V, on, et) => { const m = Math.max(...V, 1e-9); return `<div class="barras${et ? ' con' : ''}" aria-hidden="true">${V.map((v, i) => `<i class="${on(i) ? 'm' : ''}" style="height:${v / m * 100}%">${et ? `<span class="v nota">${et(v, i)}</span>` : ''}</i>`).join('')}</div>`; };
const datosT = D => { const L = D.filter(d => d[1]); return L.length ? `<dl class="lin">${L.map(d => `<dt>${d[0]}</dt><dd>${d[1]}</dd>`).join('')}</dl>` : ''; };
const mas = (t, h) => `<details class="mas"><summary>${t}</summary>${h}</details>`;
const enlace = (u, t) => /^https:\/\//.test(u || '') ? `<a class="liga" href="${E(u)}" target="_blank" rel="noopener">${E(t)}</a>` : E(t);
// calculadora: la persona escribe el momio de su casa (Novibet, Draftea o la que use)
const tuyo = (k, campos) => { const g = mem.get(k).split('|'); return `<form class="tuyo" data-k="${E(k)}"><h3>Revisa el momio de tu casa</h3><div class="campos">${campos.map((c, i) => c.o ? `<label><span class="nota">${c.t}</span><select>${c.o.map((o, n) => `<option value="${n}"${g[i] == n ? ' selected' : ''}>${E(o)}</option>`).join('')}</select></label>` : `<label><span class="nota">${c.t}</span><input type="text" autocomplete="off" inputmode="${c.m || 'text'}" placeholder="${E(c.e)}" value="${E(g[i] || '')}"></label>`).join('')}</div><p role="status"></p></form>`; };

/* ---------- NBA y NFL: partido ---------- */
const nfl = () => j.r.lg == 'NFL';
const tv = r => (X(r).tv || []).join(' o ');
/* ---------- lo más probable: se ordena por probabilidad, no por lo que paga ---------- */
const filaP = (z, pie = '') => [chico(E(z.n), E(z.j) + (z.t ? `, ${E(z.t)} h` : '') + (z.duda?.length ? `. Falta confirmar a ${E(lista(z.duda.slice(0, 3)))}` : '') + pie), pc(z.p), chico(mo(z.o), `pide ${pc(z.pide).replace(' ', '&nbsp;')}`)];
const HP = ['Selección', 'Probabilidad', 'Momio'], PIE = nota('Probable no quiere decir que deje ganancia: "pide" es lo que tendría que salir para no perder con ese momio.');
// piso: lo que el jugador alcanza unas 8 de cada 10 veces, con el porcentaje ya corregido por historial
const pisoT = x => x.ls.filter(z => z.piso).sort((a, b) => clases(x).indexOf(b.k) < 0 ? -1 : clases(x).indexOf(a.k) - clases(x).indexOf(b.k)).map(z => `${E(z.piso[0])} ${E(z.piso[0] == 1 ? ST[z.k].replace(/s( |$)/g, '$1') : ST[z.k])} (${pc(z.piso[1])})`);
const probP = () => {
  if (j.tipo == 'fut') {
    const D = [['prob', 'Ganador y goles'], ['probe', 'Faltas de equipo'], ['probt', 'Tiros de equipo']].map(([k, t]) => [t, F[k]?.[j.fecha] || []]).filter(q => q[1].length), H = (F.hp || []).filter(z => ['ganada', 'perdida'].includes(z.res)); if (!D.length && !H.length) return '';
    return panel('probable', 'a12', 'Lo más probable', `<div class="dos">${D.map(([t, L]) => `<div>${sub(t)}${tabla(HP, L.map(z => filaP(z)))}</div>`).join('') || '<p>Nada llega a 70 % con los momios de este día.</p>'}</div>` + (H.length ? `<p>Hasta hoy salieron ${H.filter(z => z.res == 'ganada').length} de ${H.length}; se esperaban ${H.reduce((a, z) => a + z.p, 0).toFixed(1)}.</p>` : '') + PIE);
  }
  const d = DIA[j.fecha], DP = [...new Set(juegos.map(g => g.fecha))].filter(f => DIA[f]?.prob), P = DP.length ? DP.flatMap(f => DIA[f].prob.filter(z => z.id.startsWith(LG() + '|')).map(z => ({ ...z, f }))).sort((a, b) => b.p - a.p).slice(0, 8) : null, J = (d?.props || []).filter(x => x.id == LG() + '|' + j.r.h).map(x => [chico(E(x.n), E(x.eq) + (x.duda?.length ? '. Falta confirmar que juegue' : '')), pisoT(x).join('<br>')]).filter(f => f[1]);
  if (!P && !J.length) return '';
  const sale = z => { const r = DIA[z.f].juegos.find(r => r.lg + '|' + r.h == z.id), f = r?.final; return f ? `. ${(f[1] > f[0]) == (z.n == r.hn + ' a ganar') && f[0] != f[1] ? 'Salió' : 'Falló'}, ${+f[0]} a ${+f[1]}` : ''; };
  const pd = P?.some(z => z.pd != null), izq = sub(DP.length > 1 ? 'Ganadores, próximos partidos' : `Ganadores, ${fch(j.fecha)}`) + (P?.length ? tabla([HP[0], HP[1], 'Caliente', ...(pd ? ['Playdoit'] : [])], P.map(z => [...filaP(DP.length > 1 ? { ...z, j: `${may(fch(z.f))}: ${z.j}` } : z, sale(z)), ...(pd ? [z.pd == null ? 'Sin abrir' : mo(z.pd)] : [])])) : '<p>Ningún favorito llega a 70 % con los momios que ya abrieron.</p>'), der = J.length ? sub(`Lo que alcanzan 8 de cada 10 veces, ${E(j.r.an)} en ${E(j.r.hn)}`) + tabla(['Jugador', 'Al menos'], J) + nota('Porcentaje corregido con temporadas pasadas. Compáralo con las líneas alternas de tu casa.') : '';
  return panel('probable', 'a12', 'Lo más probable', (der ? `<div class="dos"><div>${izq}</div><div>${der}</div></div>` : izq) + PIE);
};
const analisisUS = () => {
  const r = j.r, f = r.fac || {}, b = r.fsum || 0, c = X(r), s = j.casa ? 1 : -1, u = c.ult, N = nfl();
  const L = [['Ratings y bajas', r.A - b, ''], [N ? 'Puntos a favor y en contra' : 'Récord y diferencia', r.B - b, ''], ['Últimos juegos', f.forma || 0, u ? `${r.an}: ${u[0]}. ${r.hn}: ${u[1]}` : ''], ['Duelos previos', f.previos || 0, c.prev || ''], ['Descanso y viaje', f.fisico || 0, c.fis || ''], [r.linea && !r.stale ? 'Mercado' : 'Pronóstico externo', r.C, ''], ['Margen simulado', r.mu, '']].map(([t, v, n]) => [t, +(v * s).toFixed(1), n]).filter(x => x[1] || x[2] || x[0] != 'Duelos previos' && x[0] != 'Descanso y viaje' && x[0] != 'Últimos juegos');
  const m = Math.max(1, ...L.map(x => Math.abs(x[1])));
  return panel('analisis', 'a7', 'Quién jala el margen', L.map(([t, v, n], i) => `<div class="dato${i == L.length - 1 ? ' fin' : ''}"><span>${t}</span><b>${v ? `${E(v > 0 ? j.gana : j.contra)}, ${Math.abs(v)}` : n && !N && t[0] == 'D' && t != 'Duelos previos' ? 'Ya va en ratings' : 'Parejo'}</b><div class="eje"><i style="width:${Math.abs(v) / m * 50}%;${v < 0 ? 'left' : 'right'}:50%"></i></div>${n ? `<p class="nota">${E(n)}</p>` : ''}</div>`).join('') + nota(`Puntos a favor de cada equipo. A la izquierda, ${E(j.gana)}; a la derecha, ${E(j.contra)}. ${r.linea && !r.stale ? 'El mercado pesa 65 % y el resto 35 %.' : ''}`));
};
const finalUS = () => panel('final', 'a5', 'Cómo puede terminar', barras(j.curva, i => i > 10) + `<div class="bajo nota"><span>${E(j.contra)} por 40</span><span>Parejo</span><span>${E(j.gana)} por 40</span></div>` + tabla(['Puntos simulados', ''], [[E(j.gana), +j.marcador[0]], [E(j.contra), +j.marcador[1]], ['Total', E(j.r.mt)]].concat(j.final ? [['Terminó', j.final.map(Number).join(' a ')]] : [])) + nota('Cada barra es un margen final, en 100 mil simulaciones.'));
const jugadaDe = r => { const p = r.pick; return p.tn + (p.k == 'ml' ? ' a ganar' : ' ' + (sg(p.l) || 0)); };
const preciosP = () => {
  const c = [...new Set(j.opciones.flatMap(o => Object.keys(o.paga)))], fila = o => [o.f ? chico(E(o.n), `salió en ${+o.f[0]} de ${+o.f[1]}`) : E(o.n), pc(o.p), mo(o.justo), ...c.map(h => h == 'Playdoit' && o.otra ? chico(mo(o.otra[1]), `con ${sg(o.otra[0]) || 0}`) : o.paga[h] == null ? 'Sin abrir' : mo(o.paga[h])), o.z ? verF(o.z) : verG(o.ev, j)], H = ['Opción', 'Probabilidad', 'Justo', ...c, j.r ? 'En Caliente' : 'Al mejor precio'], O = [...j.opciones].sort((a, b) => b.p - a.p), cr = j.x?.cr;
  return panel('precios', 'a7', 'Precios', (O.length ? tabla(H, O.slice(0, 7).map(fila)) + (O.length > 7 ? mas(`Ver las ${O.length} opciones`, tabla(H, O.slice(7).map(fila))) : '') : '<p>Todavía no hay momios de este partido.</p>') + nota('De la más a la menos probable. Conviene solo si la casa paga mejor que el precio justo.' + (j.r?.playdoit?.hora ? ` Playdoit se leyó a las ${E(j.r.playdoit.hora)} h.` : '')) +
    (cr ? `<p><b>Dos opciones juntas:</b> ${E(nomF(cr.k[0], j.x))} y ${E(nomF(cr.k[1], j.x).toLowerCase())}. Se cumplen a la vez ${pc(cr.p)} de las veces; pide ${mo(cr.j)} o mejor.</p>` : '') +
    (O.length && !j.final && !empezo(j) ? tuyo('p|' + j.id, [{ t: 'Opción', o: j.opciones.map(o => o.n) }, { t: 'Momio', e: '−110 o 1.90' }]) : ''));
};
// bonos de contrato: qué le falta al jugador para cobrar
const ST = { PTS: 'puntos', REB: 'rebotes', AST: 'asistencias', TRI: 'triples', ROB: 'robos', TAP: 'tapones', PER: 'pérdidas', PRA: 'puntos, rebotes y asistencias', PA: 'puntos y asistencias', RA: 'rebotes y asistencias', PR: 'puntos y rebotes', PASE: 'yardas por pase', COM: 'pases completos', INT: 'intentos de pase', TD: 'pases de touchdown', INTE: 'intercepciones', TIERRA: 'yardas por tierra', ACA: 'acarreos', REC: 'recepciones', OBJ: 'veces buscado', RECYD: 'yardas por recepción', TDA: 'touchdowns anotados', TYR: 'yardas por tierra y recepción', GC: 'goles de campo', XP: 'puntos extra', PKI: 'puntos con el pie' };
const BO = { TDR: ['pases de touchdown atrapados', 'pase de touchdown atrapado'], TDT: ['touchdowns por tierra', 'touchdown por tierra'], TDA: ['touchdowns', 'touchdown'], CAP: ['capturas', 'captura'], INTD: ['intercepciones', 'intercepción'], REC: ['recepciones', 'recepción'], JJ: ['juegos', 'juego'] };
const dinero = v => v >= 1e6 ? `${+(v / 1e6).toFixed(2)} ${v == 1e6 ? 'millón' : 'millones'} de dólares` : `${v / 1e3} mil dólares`;
const bono = b => { const f = +(b[3] - b[4]).toFixed(1), n = BO[b[2]] || [ST[b[2]] || b[2]]; return `${f == 1 || f == .5 ? 'le falta' : 'le faltan'} ${f == .5 ? 'media' : f} ${f > 1 ? n[0] : n[1] || n[0].replace(/^yardas/, 'yarda')} para llegar a ${(+b[3]).toLocaleString('es-MX')}${b[6] ? ` y ganar ${dinero(b[6])}` : ', con premio en su contrato'}${b[7] ? ` (${b[7]})` : ''}`; };
const bonosDe = r => X(r).bonos || [];
const bonosP = () => { const B = bonosDe(j.r), N = [...new Set(B.map(b => b[1]))]; return N.length ? panel('bonos', 'a12', 'Bonos de contrato', `<div class="dos">${N.map(n => `<div>${sub(E(n))}<p class="nota">${E(B.find(b => b[1] == n)[0])}</p>${B.filter(b => b[1] == n).map(b => `<p>${E(may(bono(b)))}.</p>`).join('')}</div>`).join('')}</div>` + nota('Lo que gana cada jugador si llega a su meta. Es contexto: no cambia los porcentajes, y no recomendamos "menos" en lo que un jugador persigue.')) : ''; };
const lecturaUS = () => {
  const r = j.r, c = X(r), k = c.clima, b = (c.les || []).filter(l => l[2] != 'Probable').map(l => `${l[1]} (${l[2].toLowerCase()})`);
  return panel('lectura', 'a5', 'Lectura', `<p>${E(j.gana)} gana en ${Math.round(j.p * 100)} de cada 100 simulaciones, ${+j.marcador[0]} a ${+j.marcador[1]} en promedio.</p>${r.n ? `<p>${E(r.n)}</p>` : ''}` + datosT([['Cuándo', `${fch(j.fecha)}, ${E(j.hora)} h`], ['Sede', E(r.hn)], ['Canal', E(tv(r)) || 'Por confirmar'], ['Récord', r.rec && `${E(r.an)}, ${E(r.rec[0])}. ${E(r.hn)}, ${E(r.rec[1])}`],
    ['Clima', k && (k.techo ? 'Bajo techo' : E(`${may(k.cielo)}, ${k.t}°, viento de ${k.v} a ${k.r} km/h, lluvia ${k.ll} %. ${c.ef || k.ef || ''}`))], ['Línea', r.inicio?.sp != null && r.inicio.sp != r.sp && `${E(r.hn)} abrió en ${sg(r.inicio.sp) || 0} y va en ${sg(r.sp) || 0}`], ['Bajas', E(b.join(', '))]]));
};
// total de puntos NBA: posesiones por puntos de cada 100; ya jugado, cuál de los dos falló
const totalUS = () => {
  const r = j.r, t = r.rit; if (!t) return ''; const I = j.casa ? [1, 0] : [0, 1], N = [r.an, r.hn], f = (n, k) => [n, ...I.map(i => E(t.eq[i][k]))], e = t.e[0] + t.e[1], q = t.real, L = r.linea && !r.stale && r.tot != null;
  const ri = q && (q[0] - t.pos) * e / 100, pu = q && (q[1] + q[2] - e) * q[0] / 100, mm = v => `${Math.abs(v).toFixed(0)} puntos ${v < 0 ? 'menos' : 'más'}`;
  return panel('total', 'a12', 'De dónde sale el total', `<div class="dos"><div>${tabla(['Esta temporada', ...I.map(i => E(N[i]))], [f('Posesiones por partido', 0), f('En los últimos 10', 3), f('Anota por cada 100', 1), f('Recibe por cada 100', 2), f('Partidos', 4)])}${nota(`En la liga, ${E(t.liga[0])} posesiones y ${E(t.liga[1])} puntos por cada 100.`)}</div><div><p>Esperamos ${E(t.pos)} posesiones. De cada 100, ${E(N[I[0]])} anota ${E(t.e[I[0]])} y ${E(N[I[1]])} ${E(t.e[I[1]])}. Da ${E(t.tot)} puntos.</p>${tabla(['Si se juega a', 'Total', ...(L ? [`Línea ${E(r.tot)}`] : [])], [-3, 0, 3].map(d => { const v = t.tot + d * e / 100; return [`${d1(t.pos + d)} posesiones`, d1(v), ...(L ? [`${d1(Math.abs(v - r.tot))} ${v < r.tot ? 'abajo' : 'arriba'}`] : [])]; }))}${q ? `<p><b>Se jugó a ${E(q[0])} posesiones${q[3] ? ', con prórroga' : ''}.</b> Contra lo esperado, ${mm(ri)} por el ritmo y ${mm(pu)} por la eficiencia.</p>` : ''}</div></div>` + nota('La cuenta es sin las bajas del día. En 1,328 partidos la línea de la casa acertó más que esta cuenta: sirve para entender el total, no para apostarlo.'));
};
const OR = ['1.º', '2.º', '3.º', '4.º'];
const cuartosP = () => {
  const x = CUARTOS[j.fecha]?.[j.r.lg + '|' + j.r.h]; if (!x) return '';
  const T = x.q.map(z => z.a + z.h), k = T.indexOf(Math.max(...T)), y = x.rec, off = j.final || empezo(j), e = y && ver(y.ev);
  const reco = off ? 'Ya empezó: esto es lo que calculamos antes del juego.' : !y ? 'Todavía no leemos la línea por cuarto de Caliente. Solo conviene si queda lejos de estos números.' : y.viejo ? `Por confirmar: ${E(y.lado.toLowerCase())} de ${+y.l} en el ${OR[y.c]}, a ${mo(y.o)}. Se leyó a las ${E(x.hora)}.` : `${y.ev >= .03 && y.ev < .08 ? 'La que conviene' : 'Mejor no jugar ninguno. La más probable'} es ${E(y.lado.toLowerCase())} de ${+y.l} en el ${OR[y.c]}, a ${mo(y.o)}: le damos ${pc(y.p)}, con ventaja de ${pct(y.ev)}.${e == 'Dudosa' ? ' Tan alta suele ser error del modelo.' : ''}`;
  return panel('cuartos', 'a12', 'Puntos por cuarto', `<div class="dos"><div>${tabla(['Cuarto', E(j.r.an), E(j.r.hn), 'Los dos', 'Línea'], x.q.map((z, i) => ({ a: i == k ? 'class="fu"' : '', c: [chico(OR[i], `${pc(z.pico)} de ser el más alto`), (+z.a).toFixed(1), (+z.h).toFixed(1), T[i].toFixed(1), z.l ? `${+z.l[0]}` : 'Sin abrir'] })))}</div><div><p>${E(x.txt)}</p><p>${reco}</p>${off ? '' : tuyo('q|' + j.id, [{ t: 'Cuarto', o: OR }, { t: 'Lado', o: ['Más', 'Menos'] }, { t: 'Línea', e: '56.5', m: 'decimal' }, { t: 'Momio', e: '−110 o 1.90' }])}</div></div>` + nota('Suma de los dos equipos, sin tiempo extra. Por cuarto manda el azar: no entra a la combinada ni al historial.'));
};

/* ---------- NBA: zonas débiles (zonas.json, lo arma zonas-nba/zonas.py) ---------- */
// nombre y qué tanto se repite cada dato entre mitades de temporada; con eso se elige la zona a mirar
const ZN = { aro: ['Aro', .76], pint: ['Pintura', .63], mi: ['Media izquierda', .41], md: ['Media derecha', .23], ei: ['Esquina izquierda', .34], ed: ['Esquina derecha', .27], ai: ['Ala izquierda', .29], ad: ['Ala derecha', .26], arr: ['Triple de frente', .29], rapido: ['Contragolpe'], penetra: ['Penetración'], segunda: ['Segunda oportunidad'], parada: ['Tiro tras bote'], corte: ['Corte al aro'] };
const ZD = { aro: 'en el aro', pint: 'en la pintura', mi: 'de media distancia por la izquierda', md: 'de media distancia por la derecha', ei: 'en triples de la esquina izquierda', ed: 'en triples de la esquina derecha', ai: 'en triples del ala izquierda', ad: 'en triples del ala derecha', arr: 'en triples de frente' };
// [zona, trazo, x %, y %, nombre corto]
const ZM = [['aro', 'M203 0V50A47 47 0 0 0 297 50V0Z', 50, 14, 'Aro'], ['pint', 'M175 0V158H325V0H297V50A47 47 0 0 1 203 50V0Z', 50, 39, 'Pintura'], ['mi', 'M85 0V105A165 130 0 0 0 250 235V158H175V0Z', 26, 20, 'Media'], ['md', 'M415 0V105A165 130 0 0 1 250 235V158H325V0Z', 74, 20, 'Media'], ['ei', 'M0 0H85V105H0Z', 8.5, 16, 'Esquina'], ['ed', 'M500 0H415V105H500Z', 91.5, 16, 'Esquina'], ['ai', 'M0 105H85A165 130 0 0 0 183 224.500L160 330H0Z', 16, 71, 'Ala'], ['ad', 'M500 105H415A165 130 0 0 1 317 224.500L340 330H500Z', 84, 71, 'Ala'], ['arr', 'M183 224.500A165 130 0 0 0 317 224.500L340 330H160Z', 50, 85, 'Frente']];
const nomZ = s => String(s).normalize('NFD').replace(/[\u0300-\u036f.'’-]/g, '').toLowerCase().replace(/\s+(jr|sr|ii|iii|iv)$/, '');
const alto = n => n == 1 ? 'más alto' : n + '.º más alto';
const conZ = f => !!ZO && f > ZO.hasta;   // un partido ya contado en los datos no se lee como pronóstico
const zonasP = () => {
  if (liga != 'nba' || !conZ(j.fecha)) return ''; const T = [j.gana, j.contra], a = T[lz], d = T[1 - lz], D = ZO.eq[d], A = ZO.eq[a]; if (!D || !A) return '';
  const K = ZO.k, i = k => K.indexOf(k), dif = k => D.v[i(k)] - ZO.liga[i(k)], B = ZM.map(z => z[0]).filter(k => dif(k) > 0 && D.r[i(k)] <= 10).sort((p, q) => dif(q) * ZN[q][1] - dif(p) * ZN[p][1]).slice(0, 2);
  const les = (X(j.r).les || []).filter(l => l[0] == a), est = n => les.find(l => nomZ(l[1]) == nomZ(n))?.[2], P = (DIA[j.fecha]?.props || []).filter(x => x.id == 'NBA|' + j.r.h);
  const G = B.flatMap(k => A.j.filter(p => p[2][i(k)] && est(p[0]) != 'Fuera').map(p => ({ k, n: p[0], g: p[1], w: p[2][i(k)] })).sort((p, q) => q.w[0] / q.g - p.w[0] / p.g).slice(0, 3));
  const lin = q => { const x = P.find(x => nomZ(x.n) == nomZ(q.n)), k = i(q.k) > 3 ? 'TRI' : 'PTS', z = x && saca(x, k); return !z ? 'Sin línea' : z.l == null ? chico(E(z.e), `${ST[k]} esperados`) : chico(`Más de ${E(z.l)}`, `${ST[k]}, le damos ${pc(z.mas ? z.p : 1 - z.p)}`); };
  const tono = n => n <= 5 ? 'f2' : n <= 10 ? 'f1' : n > 25 ? 'd2' : n > 20 ? 'd1' : '', u = k => `${D.v[i(k)].toFixed(1)} puntos por juego ${ZD[k]}`;
  return panel('zonas', 'a12', 'Zonas débiles', `<div class="gente" role="group" aria-label="Elegir quién ataca">${T.map((t, n) => `<button data-z="${n}" aria-pressed="${n == lz}">Ataca ${E(t)}</button>`).join('')}</div>
  <p>${B.length ? `${E(d)} permite ${u(B[0])}, el ${alto(D.r[i(B[0])])} de la NBA; la liga promedia ${ZO.liga[i(B[0])].toFixed(1)}.${B[1] ? ` También da ${u(B[1])}, el ${alto(D.r[i(B[1])])}.` : ''}` : `${E(d)} no tiene una zona claramente débil.`}</p>
  <div class="dos"><div>${sub(`Dónde le anotan a ${E(d)}`)}<div class="zonas"><svg viewBox="0 0 500 330" preserveAspectRatio="none" aria-hidden="true">${ZM.map(z => `<path class="${tono(D.r[i(z[0])])}" d="${z[1]}"/>`).join('')}${ZM.filter(z => z[0] == B[0]).map(z => `<path class="top" d="${z[1]}"/>`).join('')}</svg>${ZM.map(z => `<span style="left:${z[2]}%;top:${z[3]}%"><span class="nota" aria-hidden="true">${z[4]}</span><span class="oculto">${ZN[z[0]][0]}: </span><b>${D.v[i(z[0])].toFixed(1)}</b><span class="nota">${D.r[i(z[0])]}.º</span></span>`).join('')}</div><p class="nota clave"><span class="f2">Permite mucho</span><span class="d2">Permite poco</span></p>${nota('Puntos por juego y su lugar en la liga: 1.º es quien más permite. Izquierda y derecha, como las ve quien ataca.')}</div>
  <div>${G.length ? sub('Quién lo aprovecha') + tabla(['Jugador', 'Anota ahí', 'Su línea'], G.map(q => [chico(E(q.n), ZN[q.k][0] + (est(q.n) && est(q.n) != 'Probable' ? `, ${E(est(q.n).toLowerCase())}` : '')), chico((q.w[0] / q.g).toFixed(1), `mete ${q.w[1]} de ${q.w[2]}`), lin(q)])) : ''}${sub('Por tipo de jugada')}${tabla(['Jugada', 'Permite', 'Lugar'], K.slice(9).map(k => [ZN[k][0], chico(D.v[i(k)].toFixed(1), `liga: ${ZO.liga[i(k)].toFixed(1)}`), D.r[i(k)] + '.º']))}</div></div>` + nota(`Tiros de campo de la temporada hasta el ${fecha(ZO.hasta)}, sin libres. Es contexto y no cambia los porcentajes: en tres temporadas, sumar la zona no mejoró el pronóstico. El aro y la pintura se repiten más de un juego a otro; las esquinas y alas cambian mucho.`));
};
const zonasJ = (x, f) => {
  if (!conZ(f) || !x.id.startsWith('NBA|')) return ''; const D = ZO.eq[x.riv], p = ZO.eq[x.eq]?.j.find(p => nomZ(p[0]) == nomZ(x.n)); if (!D || !p) return '';
  const L = p[2].map((w, i) => ({ w, i })).filter(q => q.w).sort((a, b) => b.w[0] - a.w[0]).slice(0, 4), T = p[2].reduce((a, w) => a + (w ? w[0] : 0), 0);
  return L.length ? `<div class="todo">${sub('Sus zonas contra ' + E(x.riv))}${tabla(['Zona', 'Anota ahí', 'Acierto', `Permite ${E(x.riv)}`], L.map(({ w, i }) => [chico(ZN[ZO.k[i]][0], `${pc(w[0] / T)} de sus puntos de campo`), (w[0] / p[1]).toFixed(1), chico(pc(w[1] / w[2]), `${w[1]} de ${w[2]}`), chico(D.v[i].toFixed(1), `${alto(D.r[i])}; liga: ${ZO.liga[i].toFixed(1)}`)]))}${nota('Es contexto: la proyección de arriba no cambia por esto.')}</div>` : '';
};

/* ---------- NBA y NFL: el día ---------- */
// el día del partido; si aún no trae lo que se pide, el más reciente que sí lo trae
const diaCon = f => { const D = Object.keys(DIA).filter(d => d <= j.fecha).sort().reverse(); const k = D.find(d => f(DIA[d])); return k ? DIA[k] : null; };
const jugadasP = () => {
  const d = DIA[j.fecha], P = d.juegos.filter(r => r.pick && r.lg == LG()), Z = d.juegos.filter(r => r.lg == LG() && !r.final && r.mer?.length).map(r => ({ r, z: [...r.mer].filter(z => z.ev <= .35).sort((a, b) => b.ev - a.ev)[0] })).filter(x => x.z).sort((a, b) => b.z.ev - a.z.ev).slice(0, 6), M = [...(d.cambios || [])].reverse().filter(m => !/\)$/.test(m.t)).slice(0, 6);
  const una = r => { const p = r.pick, a = p.ahora, v = viva(r), f = r.final, g = { r, fecha: d.fecha }; return `<div class="jug">${sub(v ? E(jugadaDe(r)) : `Cancelada: ${E(jugadaDe(r))}`)}<p class="nota">${E(r.an)} en ${E(r.hn)}, ${E(r.t)} h${f ? `. Final ${+f[0]} a ${+f[1]}` : ''}</p>${v ? `<p>${E(p.por)}</p>${p.contra ? `<p><b>En contra:</b> ${E(p.contra)}</p>` : ''}<p>${E(p.cancela)}</p>` : `<p>${E(p.cancelada)}</p>`}${datosT([['Publicada', `${mo(p.o)}, con ${pc(p.p)}`], ['Ahora', a && v && `${E(a.casa)}${a.l != null ? `, ${sg(a.l) || 0}` : ''} a ${mo(a.o)}. ${f ? '' : verG(a.ev, { ...g, tipo: 'us' }) + `, ${pct(a.ev)}`}`], ['Mínimo', `${mo((a || p).fair)}`], ['Tamaño', v && a?.ev >= .03 && !f && tam(a.ev, paga(a.o)).slice(8)]])}</div>`; };
  const izq = P.length ? P.map(una).join('') : `<p>${d.juegos.some(r => r.linea) ? 'Ninguna pasó el filtro este día.' : 'Todavía no hay jugadas. Se revisan cuando las casas abren sus líneas.'} Pasar también es un resultado válido.</p>`;
  const der = (Z.length ? sub('Caliente contra el mercado') + tabla(['Lo mejor de cada juego', 'Caliente', 'Justo', 'Diferencia'], Z.map(({ r, z }) => [chico(E((z.local ? r.hn : r.an) + (z.l == null ? ' a ganar' : ' ' + (sg(z.l) || 0))), `${+z.n} casas`), mo(z.o), mo(z.fair), pct(z.ev)])) + nota('Justo es el precio sin comisión de las casas de Estados Unidos, sin usar nuestro modelo.') : '') + (M.length ? sub('Se movió ese día') + tabla(['Cambio', 'Hora'], M.map(m => [chico(E(m.t), E(m.j)), E(m.h)])) : '');
  return panel('jugadas', 'a12', `Jugadas ${d.fecha == hoy() ? 'de hoy' : 'del ' + fecha(d.fecha)}`, der ? `<div class="dos"><div>${izq}</div><div>${der}</div></div>` : izq);
};
const eldia = () => {
  const d = j.tipo == 'us' ? DIA[j.fecha] : null, N = (d?.noticias || F?.noticias && j.tipo == 'fut' && F.noticias || []).filter(n => /^https:\/\//.test(n[1])), P = proximos(), V = Object.entries(VIVO.j || {}).filter(([k]) => k.startsWith(LG() + '|')).map(([k, v]) => ({ v, r: DIA[VIVO.fecha]?.juegos.find(r => r.lg + '|' + r.h == k) })).filter(x => x.r);
  const izq = (d?.bajada ? `<p>${E(d.bajada)}</p>` : '') + (N.length ? `<ul class="not">${N.map(n => `<li>${enlace(n[1], n[0])}</li>`).join('')}</ul>` : ''), der = (P.length ? sub('Próximo partido') + `<p class="reloj" role="timer" id="reloj"></p><p>${E(P[0].n)}. ${E(P[0].tv || 'Canal por confirmar')}</p>${P.length > 1 ? mas('Los que siguen y su canal', tabla(['Partido', 'Cuándo'], P.slice(1, 13).map(p => [chico(E(p.n), E(p.tv || 'Canal por confirmar')), E(p.c)]))) : ''}` : '') + (V.length ? sub('Marcadores') + tabla([`Partidos del ${fecha(VIVO.fecha)}, leídos a las ${E(VIVO.hora)} h`, ''], V.map(({ v, r }) => [chico(`${E(r.an)} en ${E(r.hn)}`, enlace(v.u, v.e)), v.m.map(Number).join(' a ')])) : '');
  return izq || der ? panel('eldia', 'a12', E(d?.titular || 'El día'), izq && der ? `<div class="dos"><div>${izq}</div><div>${der}</div></div>` : izq || der) : '';
};
const proximos = () => { const n = Date.now(), L = liga == 'futbol' ? F.j.filter(x => !x.g).map(x => ({ ts: Date.parse(x.u), n: `${x.h} contra ${x.a}`, tv: (x.aj?.tv || []).join(' o '), f: x.f, t: x.t })) : IDX.filter(f => DIA[f]).flatMap(f => DIA[f].juegos.filter(r => r.lg == LG() && !r.final).map(r => ({ ts: sello(f, r.t), n: `${r.an} en ${r.hn}`, tv: tv(r), f, t: r.t }))); return L.filter(x => x.ts > n).sort((a, b) => a.ts - b.ts).map(x => ({ ...x, c: `${fch(x.f)}, ${x.t} h` })); };
let PX = null;
const tic = () => { const e = $('reloj'); if (!e) return; if (!PX || PX.ts < Date.now() || PX.l != liga) { PX = proximos()[0]; if (PX) PX.l = liga; } if (!PX) { e.textContent = ''; return; } const s = Math.floor((PX.ts - Date.now()) / 1000), h = Math.floor(s / 3600); e.textContent = h >= 48 ? `En ${Math.floor(h / 24)} días` : [h, Math.floor(s / 60) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':'); };

/* ---------- NBA y NFL: jugadores ---------- */
const CLA = [['PTS', 'REB', 'AST', 'TRI', 'PRA'], ['PASE', 'COM', 'TD', 'TIERRA'], ['PKI', 'GC', 'XP'], ['TIERRA', 'ACA', 'RECYD', 'REC', 'TDA'], ['RECYD', 'REC', 'TDA']], ANOTA = ['PTS', 'AST', 'TRI', 'PRA', 'PA', 'PR'];
const saca = (x, k) => x.ls.find(z => z.k == k), clases = x => { const t = k => !!saca(x, k); return CLA[t('PTS') ? 0 : t('PASE') ? 1 : t('PKI') ? 2 : t('ACA') ? 3 : 4].filter(t); };
// misma gamma-Poisson del motor
const masa = z => { if (!(z.m > 0) || !(z.ve > 0)) return []; const r = z.m * z.m / z.ve, q = z.ve / (z.m + z.ve), A = []; let f = Math.exp(r * Math.log(1 - q)), t = 0; for (let i = 0; i < 2000 && t < .996; i++) { A.push(f); t += f; f *= (i + r) / (i + 1) * q; } return A; };
const cola = (z, l) => { const A = masa(z); let b = 0; for (let i = 0; i < l && i < A.length; i++) b += A[i]; const g = Number.isInteger(l) ? A[l] || 0 : 0; return [Math.max(0, 1 - b - g), b]; };
const verJ = (x, z, d) => { const g = d.juegos.find(r => r.lg + '|' + r.h == x.id), e = z.ev, mom = z.mas ? z.o : z.u; if (z.l == null || e == null) return 'Sin línea'; if (e < 0) return 'No conviene'; if (z.no) return z.no; if (!z.mas && (x.sin?.n || x.rol) && ANOTA.includes(z.k)) return 'Sin su compañero'; if (!z.mas && (x.bono || []).includes(z.k)) return 'Busca su bono'; if (mom < -190 || mom > 150) return 'Momio extremo'; if (x.duda?.length || espera(g)) return 'Esperar'; if (!fresco({ tipo: 'us', fecha: d.fecha })) return 'Por confirmar'; return e >= .08 ? 'Dudosa' : e >= .03 && z.firme ? 'Conviene' : 'Paga lo justo'; };
const FIN = { ganada: 'Salió', perdida: 'Falló', 'sin efecto': 'Sin efecto' };
const TT = { D: 'Dobles', T: 'Triples', L: 'Libres' };
const tiros = x => {
  const t = x.tir; if (!t) return ''; const z = saca(x, 'PTS'), R = t.f.map(d => [d[0], d[7] / d[8] - 1]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0], c = x.causa, q = z?.l != null ? [z.o, z.u].map(o => 1 / (1 + paga(o))) : null, dif = v => `${v < 0 ? 'faltaron' : 'sobraron'} ${Math.abs(v).toFixed(1)}`;
  return `<div class="todo">${sub('De dónde salen sus puntos')}<p>Por sus tiros esperamos ${E(t.pts)} puntos.</p>${tabla(['Tiro', 'Lanzará', 'Acierto', 'Permite el rival', 'Puntos'], t.f.map(d => [TT[d[0]], chico(E(d[1]), `últimos 10: ${E(d[6])}`), chico(pc(d[2]), `${E(d[4])} de ${E(d[5])}`), chico(E(d[7]), `liga: ${E(d[8])}`), E(d[3])]))}${datosT([['Minutos', x.min && `Esperamos ${+x.min[0]}${x.min[2] ? ' por las noticias del día' : ''}; en el año promedia ${+x.min[1]}`], ['Función', t.sin ? `Sin ${E(x.sin?.quien)} lanza ${+t.sin[1]} tiros cada 36 minutos (${+t.sin[0]} juegos); con él, ${+t.sin[2]}` : x.rol ? 'Las bajas le cambian el papel y no hay juegos para medirlo' : 'Sin cambio de papel que podamos medir'], ['Rival', Math.abs(R[1]) < .05 ? `${E(x.riv)} permite casi lo mismo que la liga` : `${E(x.riv)} permite ${Math.round(Math.abs(R[1]) * 100)} % ${R[1] > 0 ? 'más' : 'menos'} intentos de ${TT[R[0]].toLowerCase()} que la liga`], ['Precio', q && `"Más" necesita acertar ${pc(q[0])} y "menos" ${pc(q[1])}. Les damos ${pc(z.mas ? z.p : 1 - z.p)} y ${pc(z.mas ? 1 - z.p : z.p)}`], ['Frecuencia', q && z.fr && `Pasó de ${+z.l} en ${+z.fr[0]} de ${+z.fr[0] + +z.fr[1]} juegos del año`], ['Resultado', c && `Contra lo esperado, ${dif(c[0])} puntos por minutos, ${dif(c[1])} por tiros y ${dif(c[2])} por puntería`]])}</div>`;
};
const conProps = d => (d.props || []).some(x => x.id.startsWith(LG()));
let DJ = null;
const jugadoresUS = () => {
  const d = DJ = diaCon(conProps); if (!d) return panel('jugadores', 'a12', 'Jugadores', '<p>El análisis de jugadores sale el mismo día del partido.</p>');
  const L = d.props.filter(x => x.id.startsWith(LG())), x = L.find(x => x.n == fig) || L.find(x => x.id == LG() + '|' + j.r.h && d.fecha == j.fecha) || L[0]; fig = x.n;
  const K = clases(x); let z = saca(x, mk) || saca(x, K[0]); mk = z.k;
  const V = todos ? [...x.ls].sort((a, b) => (K.indexOf(a.k) + 99) % 99 - (K.indexOf(b.k) + 99) % 99) : K.map(k => saca(x, k)), g = d.juegos.find(r => r.lg + '|' + r.h == x.id), re = x.real, B = (g ? bonosDe(g) : []).filter(b => b[1] == x.n), A = masa(z), paso = Math.ceil(A.length / 22) || 1, C = []; for (let i = 0; i < A.length; i += paso) C.push(A.slice(i, i + paso).reduce((a, b) => a + b, 0));
  const lado = v => z.l == null || (z.mas ? v > z.l : v < z.l), n10 = z.ult.filter(lado).length, pr = z.prom ? z.p10 / z.prom - 1 : 0, y = x.pub;
  return panel('jugadores', 'a12', 'Jugadores', `<p class="nota">${d.fecha == j.fecha && !re ? `Lo que esperamos para ${fch(d.fecha)}.` : `Última jornada con análisis de jugadores: ${fecha(d.fecha)}.${re ? ' Lo que esperábamos y lo que hicieron.' : ''}`}${x.hora ? ` Líneas de Caliente de las ${E(x.hora)}.` : ''}</p><div class="pf"><div class="gente" id="gente" role="group" aria-label="Elegir jugador">${L.map(f => `<button data-f="${E(f.n)}" aria-pressed="${f == x}">${E(f.n)}</button>`).join('')}</div>
   <div>${sub(`${E(x.n)}, ${E(x.eq)} contra ${E(x.riv)}`)}${tabla(['Mercado', 'Esperado', 'Normal', 'Línea', 'Le damos', re ? 'Hizo' : 'Precio'], V.map(q => ({ a: `data-m="${E(q.k)}"${q == z ? ' aria-current="true"' : ''}`, c: [`<button aria-label="Ver ${E(ST[q.k])}">${E(may(ST[q.k] || q.k))}</button>`, q.k == 'TDA' ? pc(q.p1) : E(q.e), `${E(q.r[0])} a ${E(q.r[1])}`, q.l == null ? 'Sin línea' : `${q.mas ? 'Más' : 'Menos'} de ${E(q.l)}`, q.p == null ? '' : pc(q.p), re ? `<b>${E(re[q.k] ?? 'Sin dato')}</b>` : E(verJ(x, q, d))] })), 'merc')}${x.ls.length > K.length ? `<button class="boton" data-todos>${todos ? 'Solo lo principal' : `Ver los ${x.ls.length} mercados`}</button>` : ''}</div>
   <div>${sub(`Últimos ${z.ult.length} juegos: ${E(ST[z.k])}`)}${barras(z.ult, i => lado(z.ult[i]), v => E(v))}<p class="nota">${z.l == null ? 'Del más viejo al más reciente.' : `Marcados, los ${n10} que quedaron ${z.mas ? 'arriba' : 'abajo'} de ${E(z.l)}.`}</p>${C.length > 3 ? sub('Cómo se reparte la simulación') + barras(C, i => lado(i * paso + (paso - 1) / 2)) + `<div class="bajo nota"><span>0</span><span>${Math.round(A.length / 2)}</span><span>${A.length - 1}</span></div>` : ''}</div>
   <div class="todo"><p>${E(x.nota)}</p>${z.piso && !re ? `<p><b>Piso:</b> al menos ${E(z.piso[0])} ${E(ST[z.k])}, ${pc(z.piso[1])} de las veces.</p>` : ''}<p>${Math.abs(pr) >= .08 ? `${pr > 0 ? 'Al alza' : 'A la baja'} en ${E(ST[z.k])}: ${E(z.p10)} en los últimos ${z.ult.length} contra ${E(z.prom)} en el año.` : `Viene en su promedio de ${E(ST[z.k])}: ${E(z.prom)}.`}${z.psin != null && x.sin ? ` Sin ${E(x.sin.quien)} promedia ${E(z.psin)}.` : ''}${z.riv?.length ? ` Contra ${E(x.riv)} este año: ${E(lista(z.riv.map(v => v[1])))}.` : ''}</p>${B.length ? `<p><b>Bono de contrato.</b> ${E(may(B.map(bono).join('; ')))}.</p>` : ''}${x.duda?.length ? `<p>Falta confirmar a ${E(lista(x.duda))}: la proyección puede cambiar.</p>` : ''}${y ? `<p><b>Publicada a las ${E(y.hora)}:</b> ${y.mas ? 'más' : 'menos'} de ${E(y.l)} ${E(ST[y.k])} a ${mo(y.o)}, con ${pc(y.p)}.${y.res ? ` ${FIN[y.res] || ''}.` : ''}</p>` : ''}</div>${tiros(x)}${zonasJ(x, d.fecha)}${re || A.length < 2 ? '' : `<div class="todo">${tuyo(`j|${d.fecha}|${x.n}|${z.k}`, [{ t: may(ST[z.k]), o: ['Más de', 'Menos de'] }, { t: 'Línea', e: String(z.l ?? z.e), m: 'decimal' }, { t: 'Momio', e: '−110 o 1.90' }])}</div>`}</div>`);
};
const ORD = { Improbable: 0, 'En duda': 1, Duda: 1, Probable: 2, Fuera: 3 };
const bajasT = (B, pie) => { const f = b => [chico(E(b[0]), E(b[1] + (b[3] ? ', ' + b[3] : ''))), b[2] == 'Fuera' ? `<b>${E(b[2])}</b>` : E(b[2]), E(b[4] || 'Sin fecha')], H = ['Jugador', 'Estado', 'Regreso']; return panel('bajas', '', 'Lesionados', B.length ? tabla(H, B.slice(0, 8).map(f), 'an ') + (B.length > 8 ? mas(`Ver los ${B.length}`, tabla(H, B.slice(8).map(f), 'an ')) : '') + nota(pie) : '<p>Sin bajas reportadas.</p>'); };
const bajasUS = () => { const d = diaCon(d => d.juegos.some(r => r.lg == LG() && X(r).les?.length)), mios = [j.gana, j.contra], B = d ? d.juegos.filter(r => r.lg == LG()).flatMap(r => X(r).les || []).map(l => [l[1], l[0], l[2], l[3], l[4]]).sort((a, b) => mios.includes(b[1]) - mios.includes(a[1]) || (ORD[a[2]] ?? 4) - (ORD[b[2]] ?? 4)) : []; return bajasT(B, d ? `Reporte del ${fecha(d.fecha)}${d.ctx_hora ? `, ${E(d.ctx_hora)} h` : ''}. El regreso es la fecha más próxima que dan los equipos.` : ''); };
const RES = { ganada: 'Ganada', perdida: 'Fallada', cancelada: 'Cancelada', pendiente: 'Por jugarse', empate: 'Empate' };
const boleto = (t, f, o, p, res, L, pie = '') => `<div class="dato"><b>${t}${res && res != 'pendiente' ? ', ' + (RES[res] || res).toLowerCase() : ''}</b><b>${mo(o)}</b><span class="nota">${fecha(f)}, ${(p * 100).toFixed(1)} % de salir</span></div>` + tabla(['Selección', 'Momio', !res || res == 'pendiente' ? 'Probabilidad' : 'Resultado'], L) + pie;
const nomP = z => z.t + (z.l == null ? ' a ganar' : ' ' + (sg(z.l) || 0));
const combinadaUS = () => { const d = diaCon(d => d.combinada || d.sonador), f = c => c.piernas.map(z => [E(nomP(z)), mo(z.o), z.res == 'pendiente' || !z.res ? pc(z.p) : RES[z.res] || E(z.res)]); return panel('combinada', '', 'Combinadas', d ? (d.combinada ? boleto('La combinada', d.fecha, d.combinada.o, d.combinada.p, d.combinada.res, f(d.combinada), d.combinada.crit == 'prob' ? nota('Van los favoritos más probables, no los que mejor pagan.') : '') : '') + (d.sonador ? boleto('El soñador', d.fecha, d.sonador.o, d.sonador.p, d.sonador.res, f(d.sonador), nota(`Sale 1 de cada ${Math.round(1 / d.sonador.p).toLocaleString('es-MX')}. Lo normal es que no salga.`)) : '') : '<p>Se arma el mismo día, con momios de Caliente.</p>'); };
// arma tu combinada: una opción por partido; se guarda en este navegador
const abiertas = () => juegos.filter(g => g.fecha == j.fecha && !g.final && !empezo(g) && g.opciones.some(o => o.paga.Caliente != null));
const boletoMio = () => { const k = liga + j.fecha; if (!bol[k]) { try { bol[k] = JSON.parse(mem.get('b' + k) || '{}'); } catch { bol[k] = {}; } } return bol[k]; };
const armaP = () => {
  const G = abiertas(); if (!G.length) return panel('arma', 'a12', 'Arma tu combinada', `<p>Se puede armar cuando Caliente abre los momios de ${fch(j.fecha)}, antes de que empiecen los partidos.</p>`);
  const B = boletoMio(), op = g => g.opciones.map((o, i) => [o, i]).filter(([o, i]) => o.paga.Caliente != null && i < 4), f = g => `<div class="arm"><p>${E(g.gana)} <span class="nota">contra ${E(g.contra)}, ${E(g.hora)} h</span></p><div>${op(g).map(([o, i]) => `<button data-b="${E(g.id)}" data-i="${i}" aria-pressed="${B[g.id] === i}"><span>${E(o.n)}</span><span>${mo(o.paga.Caliente)}</span></button>`).join('')}</div></div>`;
  const L = G.filter(g => g.opciones[B[g.id]]?.paga.Caliente != null).map(g => ({ g, o: g.opciones[B[g.id]] })), dec = L.reduce((a, x) => a * (1 + paga(x.o.paga.Caliente)), 1), p = L.reduce((a, x) => a * x.o.p, 1), e = p * dec - 1;
  return panel('arma', 'a12', 'Arma tu combinada', `<div class="dos"><div>${G.slice(0, 5).map(f).join('')}${G.length > 5 ? mas(`Más partidos (${G.length - 5})`, G.slice(5).map(f).join('')) : ''}</div><div>${sub('Tu boleto')}${L.length ? tabla(['Selección', 'Momio', 'Probabilidad'], L.map(x => [E(x.o.n), mo(x.o.paga.Caliente), pc(x.o.p)])) + datosT([['Paga', mo(dec >= 2 ? (dec - 1) * 100 : -100 / (dec - 1))], ['Sale', `${(p * 100).toFixed(1)} % de las veces`], ['Cada $100', `cobran $${Math.round(dec * 100).toLocaleString('es-MX')}`]]) + `<p>${L.length < 2 ? 'Agrega otro partido para combinar.' : e < 0 ? `A la larga pierde ${(-e * 100).toFixed(1)} %: cada partido le suma comisión a la casa.` : 'En papel tiene ventaja, pero el error del modelo se multiplica con cada partido.'}</p><button class="boton" data-vacia>Vaciar</button>` : '<p>Vacío. Toca un momio para agregarlo; va una opción por partido.</p>'}</div></div>`);
};

/* ---------- fútbol ---------- */
const verF = z => { const o = z.o.length ? z.o.reduce((a, b) => paga(b[1]) > paga(a[1]) ? b : a)[1] : null, x = j.x; if (o == null) return 'Aún no se sabe'; if (z.ev < 0) return 'No conviene'; if (z.ev < .03) return 'Paga lo justo'; if (z.ev > .08) return 'Dudosa'; if (o < -190 || o > 150 || z.k == 'X' || Math.max(x.p[0], x.p[2]) > .8) return 'Fuera de filtro'; if (z.a == null || z.a <= 1 / (1 + paga(o)) || x.poco || z.em < 0 || Math.abs(z.a - z.b) > .1) return 'Sin respaldo'; if (!fresco(j)) return 'Por confirmar'; return F.hist.some(h => h.id == x.id && h.res == 'pendiente' && h.k == z.k) ? 'Conviene' : 'A vigilar'; };
const nor = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z]+/).filter(w => w.length > 2);
const fuera = (x, n) => (x.aj?.les || []).find(l => { const a = nor(l[1]), b = nor(n); return a.length && b.length && a.at(-1) == b.at(-1) && (a.length < 2 || b.length < 2 || a[0][0] == b[0][0]); })?.[2] || '';
const analisisF = () => { const c = j.x.cmp || {}, C = [['g', 'Goles'], ['gc', 'Goles recibidos', 1], ['po', 'Posesión, %'], ['t', 'Tiros'], ['z', 'Tiros a puerta'], ['c', 'Tiros de esquina'], ['fa', 'Faltas', 1], ['am', 'Tarjetas amarillas', 1]].filter(q => c[q[0]]); return panel('analisis', 'a7', 'Cómo llegan', C.map(([k, t, inv]) => { const a = c[k][j.i], b = c[k][1 - j.i], m = a == b ? -1 : a > b != !!inv ? 0 : 1; return `<div class="dato cara"><b>${d1(a)}</b><span>${t}</span><b>${d1(b)}</b><div class="eje"><i class="${m == 0 ? 'm' : ''}" style="flex:${+a || .01}"></i><i class="${m == 1 ? 'm' : ''}" style="flex:${+b || .01}"></i></div></div>`; }).join('') + nota(`Promedio de sus últimos 10 juegos; marcado, el que llega mejor. A la izquierda, ${E(j.gana)}; a la derecha, ${E(j.contra)}.`)); };
const finalF = () => { const x = j.x, g = x.gd, m = Math.max(...g), n = x.gt?.n; return panel('final', 'a5', 'Cuántos goles caen', barras(g, i => g[i] == m, v => pc(v)) + `<div class="cada nota">${g.map((_, i) => `<span>${i == 5 ? '5 o más' : i}</span>`).join('')}</div>` + (n ? nota(`En sus últimos ${n} partidos: ${x.gt.d.map((v, i) => `${i == 5 ? '5 goles o más' : i == 0 ? 'sin goles' : i == 1 ? '1 gol' : i + ' goles'} en ${+v}`).join(', ')}.`) : '') + tabla(['Marcadores más probables', ''], x.m.slice(0, 3).map(q => [`${+q[j.i]} a ${+q[1 - j.i]}`, pc(q[2])]).concat(j.final ? [['Terminó', j.final.map(Number).join(' a ')]] : []))); };
const lecturaF = () => {
  const x = j.x, a = x.aj || {}, q = F.hist.find(z => z.id == x.id), [i, k] = j.T, T = [x.h, x.a], s = (F.ligas[x.lg] || [])[3];
  return panel('lectura', 'a5', 'Lectura', (x.lec || []).map(t => `<p>${E(t)}</p>`).join('') + (a.n ? `<p>${E(a.n)}</p>` : '') + (q ? `<p><b>${E(q.n)} a ${mo(q.o)} en ${E(q.c)}.</b> ${E(a.por || '')} ${E(a.cancela || '')}</p>${a.contra ? `<p><b>En contra:</b> ${E(a.contra)}</p>` : ''}` : '') + (x.poco ? '<p>Hay pocos partidos de alguno en esta liga: el modelo propio no alcanza para recomendar.</p>' : '') +
    datosT([['Cuándo', `${fch(x.f)}, ${E(x.t)} h${x.cl ? '. Clásico' : ''}`], ['Sede', E(x.h)], ['Liga', E(j.liga)], ['Canal', E((a.tv || []).join(' o ')) || 'Por confirmar'], ['Descanso', x.des?.every(v => v != null) && (x.des[0] > 30 && x.des[1] > 30 ? 'Los dos regresan de un receso' : `${E(T[i])}, ${+x.des[i]} días. ${E(T[k])}, ${+x.des[k]} días`)], ['Entre ellos', E((x.h2 || []).map(m => `${m[1]} ${m[2]} a ${m[3]} ${m[4]} (${m[0].slice(5, 7)}/${m[0].slice(0, 4)})`).join(', '))], ['Movimiento', x.mov && `En DraftKings ${E(x.h)} pasó de ${mo(x.mov[0][0])} a ${mo(x.mov[1][0])}; ${E(x.a)}, de ${mo(x.mov[0][2])} a ${mo(x.mov[1][2])}`], ['Goles', `${x.LA ? `Nuestro modelo, ${E(x.LA[i])} a ${E(x.LA[k])}. ` : ''}${x.LB ? `Mercado, ${E(x.LB[i])} a ${E(x.LB[k])}. ` : ''}Mezcla, ${E(x.L[i])} a ${E(x.L[k])}`], ['La liga', s && `${E(s.g)} goles por juego, gana el local ${pc(s.h)}, empate ${pc(s.x)}, ambos anotan ${pc(s.b)}`]]));
};
// ambos anotan: cuántas veces marcó y recibió cada uno, y los dos cruces de ataque contra defensa
const ambosF = () => {
  const x = j.x, b = x.ba; if (!b) return ''; const T = [x.h, x.a], z = x.ls.find(z => z.k == 'BS'), de = (k, c) => j.T.map(i => { const t = b.t[i][c]; return t[0] ? `${+t[k]} de ${+t[0]}` : 'Sin juegos'; }), m = b.cr && (b.cr[0] < b.cr[1] ? 0 : 1), no = j.final && [0, 1].filter(i => !x.g[i]);
  return panel('ambos', 'a12', 'Ambos anotan', `<div class="dos"><div>${tabla(['Esta temporada en la liga', ...j.T.map(i => E(T[i]))], [['Anotó', ...de(1, 0)], ['Recibió gol', ...de(2, 0)], ['Anotaron los dos', ...de(3, 0)], [chico('Anotó', 'solo en casa o solo fuera'), ...de(1, 1)], [chico('Recibió gol', 'solo en casa o solo fuera'), ...de(2, 1)]])}</div><div>${j.T.map(i => medida(`${E(T[i])} anota`, pc(b.mk[i]), b.mk[i], b.cr?.[i])).join('')}${z ? `<p><b>Anotan los dos ${pc(z.p)} de las veces.</b> Pide ${mo(z.j)} o mejor.</p>` : ''}${b.cr ? `<p>Por pura cuenta de partidos daría ${pc(b.g)}. El cruce más flojo es el gol de ${E(T[m])}.</p>` : ''}${no ? `<p><b>${no.length ? `No anotó ${E(lista(no.map(i => T[i])))}` : 'Anotaron los dos'}.</b>${x.rz && x.rt && x.rt.every(v => v != null) && x.rz.every(v => v != null) ? ` ${j.T.map(i => `${E(T[i])}: ${+x.rt[i]} tiros, ${+x.rz[i]} a puerta`).join('. ')}.` : ''}</p>` : ''}</div></div>` + nota('La barra es nuestra probabilidad, con el mercado incluido. La raya promedia cuánto anota uno y cuánto recibe el otro. En 11,501 partidos esa cuenta sola falló más que nuestra probabilidad. Cuentan los 90 minutos y el descuento.'));
};
const totalesF = () => { const x = j.x; if (!x.es) return ''; const L = [['t', 'Tiros'], ['z', 'Tiros a puerta'], ['c', 'Tiros de esquina'], ['am', 'Tarjetas amarillas']].filter(l => x.es[l[0]]); return panel('totales', 'a12', 'Tiros, esquinas y tarjetas', `<div class="cuatro">${L.map(([k, n]) => { const e = x.es[k]; return `<div>${sub(n)}<p>Se esperan ${d1(e.e[0] + e.e[1])}: ${d1(e.e[j.i])} y ${d1(e.e[1 - j.i])}.</p>${e.l.map(l => medida(`Más de ${E(l[0])}`, pc(l[1]), l[1], e.n ? l[2] / e.n : null)).join('')}</div>`; }).join('')}</div>${x.ec?.length ? sub('Tiros de esquina en Caliente, a tres opciones') + tabla(['Línea', 'Más', 'Paga', 'Menos', 'Paga '], x.ec.map(l => [E(l[0]), pc(l[3]), mo(l[1]), pc(l[4]), mo(l[2])])) : ''}` + nota(`La barra es la simulación y la raya, cuántas veces pasó en los últimos juegos de los dos.${x.ec?.length ? ' Si salen justo los de la línea, pierden las dos.' : ''} Son datos, no jugadas.`)); };
const faltasF = () => {
  const x = j.x, f = x.fal, e = x.es?.fa?.e, mt = x.mt || {}; if (!f) return ''; const T = [x.h, x.a], d = (t, v) => [t, ...j.T.map(v)], alm = l => `${Math.ceil(l)} o más`;
  const pre = (k, i) => tabla(['Al menos', 'Le damos', 'Caliente'], mt[k][i].filter(l => l[2] >= .4).map(l => [alm(l[0]), pc(l[2]), mo(l[1])]));
  return panel('faltas', 'a12', 'Faltas', `<div class="dos"><div>${tabla(['Por partido', ...j.T.map(i => E(T[i]))], [d('Comete', i => d1(f.co[i])), d('Recibe su rival', i => d1(f.re[1 - i])), d('Cruce de las dos', i => d1(f.cr[i])), d('Mediana', i => d1(f.me[i])), d('Mínimo y máximo', i => `${+f.ra[i][0]} y ${+f.ra[i][1]}`), ...(e ? [d('Esperamos', i => `<b>${d1(e[i])}</b>`)] : [])])}${nota(`Últimos ${lista(j.T.map(i => `${+f.n[i]} de ${E(T[i])} ${i ? 'fuera' : 'en casa'}`))}${f.rj.some(Boolean) ? `; hubo roja en ${lista(j.T.map(i => String(+f.rj[i])))}` : ''}.`)}</div><div>${j.T.map(i => sub(E(T[i])) + (mt.fa?.[i]?.length ? pre('fa', i) : tabla(['Al menos', 'Le damos', 'Pasó'], f.l[i].map(l => [alm(l[0]), pc(l[1]), `${+l[2]} de ${+f.n[i]}`])))).join('')}</div></div>` +
    (mt.t?.some(l => l?.length) || mt.z?.some(l => l?.length) ? mas('Tiros de equipo en Caliente', `<div class="dos">${j.T.map(i => `<div>${['t', 'z'].filter(k => mt[k]?.[i]?.length).map(k => sub(`${E(T[i])}, ${k == 't' ? 'tiros' : 'tiros a puerta'}`) + pre(k, i)).join('')}</div>`).join('')}</div>`) : ''));
};
const formaF = () => { const x = j.x, U = { G: 'Ganó', E: 'Empató', P: 'Perdió' }, uno = i => { const t = i ? x.fa : x.fh, e = x.xt?.[i] || {}; if (!t) return ''; const r = (a, v) => [a, `${+v} de ${+t.n}`]; return `<div>${sub(E(i ? x.a + ' fuera' : x.h + ' en casa'))}<p>${+t.r[0]} ganados, ${+t.r[1]} empatados y ${+t.r[2]} perdidos. Anota ${E(t.gf)} y recibe ${E(t.gc)} por partido.</p>${tabla([`Últimos ${+t.n}`, ''], [r('Anotó', t.m), r('Anotó 2 o más', t.m2), r('Recibió gol', t.c), r('Recibió 2 o más', t.c2), ...(e.z ? [['Tiros a puerta, a favor y en contra', e.z.map(d1).join(' y ')]] : []), ...(e.c ? [['Tiros de esquina, a favor y en contra', e.c.map(d1).join(' y ')]] : []), ...(e.p5?.[1] ? [[`Puntos en los últimos ${e.p5[1] / 3}`, `${+e.p5[0]} de ${+e.p5[1]}`]] : [])])}${mas('Sus últimos partidos', tabla(['Rival', 'Resultado'], t.u.map(u => [E(u[3]), `${U[u[0]] || E(u[0])} ${+u[1]} a ${+u[2]}`])))}</div>`; }; const h = j.T.map(uno).join(''); return h ? panel('forma', 'a12', 'En casa y fuera', `<div class="dos">${h}</div>`) : ''; };
const uno = m => 1 - Math.exp(-m), dosP = m => 1 - Math.exp(-m) * (1 + m);
const jugadoresF = () => {
  const x = j.x; if (!FE) return panel('jugadores', 'a12', 'Quién puede anotar', '<p>No se pudieron leer los jugadores.</p>');
  const h = j.T.map(i => { const f = x.fx?.[i] || [1, 1, 1, 1], J = (FE.e[x.eq?.[i]]?.j || []).filter(p => fuera(x, p[1]) != 'Fuera').map(p => { const m = p[12]; return { p, v: [uno(m[0] * f[0]), uno(m[1] * f[0]), uno(m[3] * f[2]), dosP(m[2] * f[1]), uno(m[4] * f[3])] }; }).sort((a, b) => b.v[0] - a.v[0]).slice(0, 9), o = (p, n) => { const v = x.pj?.[p[0]]?.[n]; return v ? `<span class="nota">${mo(v)}</span>` : ''; }; return J.length ? `<div>${sub(E(i ? x.a : x.h))}${tabla(['Jugador', 'Gol', 'Asistencia', 'A puerta', '2 tiros', 'Tarjeta'], J.map(({ p, v }) => [chico(E(p[1]), `${fuera(x, p[1]) ? 'En duda. ' : ''}${+p[5]} ${p[5] == 1 ? 'gol' : 'goles'}, ${+p[6]} asist., ${d1(p[7] / (p[3] || 1))} tiros`), `<b>${pc(v[0])}</b>${o(p, 0)}`, pc(v[1]) + o(p, 1), pc(v[2]) + o(p, 2), pc(v[3]) + o(p, 5), pc(v[4])]), 'jf')}${J[0].p[12].length > 6 && f.length > 5 ? mas('Faltas, 1 o más', tabla(['Jugador', 'Comete', 'Recibe'], J.map(({ p }) => [E(p[1]), pc(uno(p[12][5] * f[4])) + o(p, 6), pc(uno(p[12][6] * f[5])) + o(p, 8)]))) : ''}</div>` : ''; }).join('');
  return panel('jugadores', 'a12', 'Quién puede anotar', h ? `<div class="dos">${h}</div>` + nota(`Probabilidad si sale de titular.${x.pj ? ' Abajo, lo que paga Caliente: en jugadores suele pedir mucho más de lo que sale. Son datos, no jugadas.' : ' Todavía sin momios de jugador.'}`) : '<p>Sin datos de jugadores de estos equipos.</p>');
};
const HO = q => q == 'G' ? 0 : /^(LF|RF|CF)/.test(q) ? 4 : q == 'F' ? 4.5 : /^AM/.test(q) ? 3 : /^DM/.test(q) ? 2 : /M/.test(q) ? 2.5 : 1, XO = q => /^L/.test(q) ? 0 : /-L$/.test(q) ? 1 : /-R$/.test(q) ? 3 : /^R/.test(q) ? 4 : 2;
const alineaF = () => {
  const x = j.x, una = i => { const a = FE?.e[x.eq?.[i]]?.a; if (!a || a[2].length < 11) return ''; const S = [...a[2]].sort((p, q) => HO(p[4]) - HO(q[4]) || p[3] - q[3]), n = [1, ...a[0].split('-').map(Number)]; if (n.reduce((s, v) => s + v) != 11) n.splice(0, 9, 1, 4, 3, 3); let k = 0; const L = n.map(v => S.slice(k, k += v).sort((p, q) => XO(p[4]) - XO(q[4]))); return `<div>${sub(`${E(i ? x.a : x.h)}, ${E(a[0])}`)}<div class="cancha"><svg viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M1 1H299V399H1ZM75 399V336H225V399M115 399V376H185V399M105 1A45 45 0 0 0 195 1"/></svg>${L.map((f, y) => f.map((p, z) => { const u = fuera(x, p[1]); return `<span class="nota" style="left:${(z + .5) / f.length * 100}%;top:${90 - y * (80 / (L.length - 1))}%;width:${100 / f.length}%"><b>${E(p[2])}</b>${E(p[1].split(' ').length > 1 ? p[1].split(' ').slice(1).join(' ') : p[1])}${u ? ` (${E(u.toLowerCase())})` : ''}</span>`; }).join('')).join('')}</div>${nota(`Titulares del ${fecha(a[1])}.`)}</div>`; }, h = j.T.map(una).join('');
  return h ? panel('alineaciones', 'a12', 'Alineaciones', `<div class="dos">${h}</div>` + nota('Son las de su último juego, no las de este partido. Las oficiales salen cerca de una hora antes.')) : '';
};
const jugadasF = () => { const P = F.hist.filter(z => z.res == 'pendiente'), C = (F.cerca?.[j.fecha] || []).filter(z => { const x = F.j.find(x => x.id == z.id); return x && Date.parse(x.u) > Date.now(); }); return panel('jugadas', 'a12', 'Jugadas de fútbol', P.length ? tabla(['Jugada', 'Momio', 'Casa', 'Probabilidad'], P.map(z => [chico(E(z.n), `${E(z.j)}, ${fecha(z.f)}`), mo(z.o), E(z.c), pc(z.p)])) + nota('Tamaño: 0.25 unidades mientras el modelo de fútbol esté en prueba.') : C.length ? `<p>Ninguna opción de este día paga lo suficiente. Las más cercanas y el momio que habría que esperar:</p>` + tabla(['Opción', 'Momio', 'Casa', 'Pide'], C.map(z => [chico(E(z.n), E(z.j)), mo(z.o), E(z.c), mo(z.pide)])) : '<p>Ninguna opción pasa el filtro por ahora.</p>'); };
const bajasF = () => { const m = [j.gana, j.contra]; return bajasT(todosF().filter(x => x.f == j.fecha).flatMap(x => x.aj?.les || []).map(b => [b[1], b[0], b[2], b[3] || '', '']).sort((a, b) => m.includes(b[1]) - m.includes(a[1]) || (ORD[a[2]] ?? 4) - (ORD[b[2]] ?? 4)), `Reporte para los partidos de ${fch(j.fecha)}.`); };
const combinadaF = () => { const c = F.comb.find(c => c.f == j.fecha) || F.comb.at(-1); return panel('combinada', '', 'Combinada de fútbol', c ? boleto('La combinada', c.f, c.dec >= 2 ? (c.dec - 1) * 100 : -100 / (c.dec - 1), c.p, c.res, c.L.map(z => [chico(E(z.n), E(z.j)), mo(z.o), z.res == 'pendiente' ? pc(z.p) : RES[z.res] || E(z.res)]), c.dec * c.p < 1 ? nota('Paga menos de lo que tendría que pagar por su probabilidad.') : '') : '<p>No hay combinada para este día.</p>'); };
const lideresF = () => { const D = FE?.l || {}, L = AJUSTES.orden.filter(l => D[l]); if (!L.length) return ''; const l = D[lider] ? lider : D[j.x.lg] ? j.x.lg : L[0], d = D[l]; return panel('lideres', 'a12', 'Líderes de la temporada', `<label class="elige"><span class="nota">Liga</span><select id="lider">${L.map(k => `<option value="${k}"${k == l ? ' selected' : ''}>${E((F.ligas[k] || [k])[0])}</option>`).join('')}</select></label><div class="cuatro">${[['g', 'Goles'], ['a', 'Asistencias'], ['t', 'Tiros'], ['z', 'Tiros a puerta'], ['am', 'Amarillas'], ['fa', 'Faltas cometidas'], ['fr', 'Faltas recibidas']].filter(q => d[q[0]]?.length).map(([k, n]) => `<div>${sub(n)}${tabla(['Jugador', ''], d[k].map(p => [chico(E(p[0]), E(p[1])), E(p[2])]))}</div>`).join('')}</div>`); };

/* ---------- historial ---------- */
const REC = { ganada: 'Acertó', perdida: 'Falló', empate: 'Empate', pendiente: 'Sin dato', 'sin efecto': 'No jugó' };
const jornadas = () => Object.keys(CIERRE).sort().reverse();
const cierreP = () => {
  const L = jornadas(); if (!L.length) return ''; if (!CIERRE[cf]) cf = L[0]; const o = CIERRE[cf], C = o.cat.filter(c => c.t), tx = o.txt || {};
  return panel('historial', 'a12', '¿Le atinamos?', `<label class="elige"><span class="nota">Jornada</span><select id="cf">${L.map(f => `<option value="${f}"${f == cf ? ' selected' : ''}>${may(fecha(f))}</option>`).join('')}</select></label><div class="dos"><div>${C.map(c => medida(E(c.n), `${+c.g} de ${+c.t}`, c.g / c.t, c.esp / c.t, (c.k == 'jug' || c.k == 'prop') && c.u != null ? `${un(c.u)} unidades` : '')).join('')}${nota('La barra es lo que se acertó y la raya, lo que esperábamos.')}${o.cal?.length ? sub('¿Los porcentajes fueron honestos?') + o.cal.map(c => medida(`Le dimos ${E(c[0])}`, pc(c[3]), c[3], c[2], `${+c[1]} pronósticos`)).join('') : ''}</div><div>${[['bien', 'Qué salió bien'], ['mal', 'Qué falló'], ['falto', 'Qué faltó contemplar'], ['sigue', 'Qué se cambia para mañana']].filter(q => tx[q[0]]?.length).map(([k, t]) => sub(t) + `<ul>${tx[k].map(z => `<li>${E(z)}</li>`).join('')}</ul>`).join('')}</div></div>` +
    mas('Ver cada pronóstico', o.cat.filter(c => c.k != 'todos' && c.det?.length).map(c => sub(E(c.n)) + tabla(['Pronóstico', 'Le dimos', 'Resultado'], c.det.map(d => [E(d[0]), pc(d[2]), REC[d[1]] || E(d[1])]))).join('')) + nota('Un día no demuestra nada: los pesos del modelo solo se mueven con muchos resultados juntos.'));
};
const medicionP = () => {
  const Q = jornadas().filter(f => CIERRE[f].med), P = LC(); if (!Q.length) return '';
  const cu = k => { const A = P.filter(x => x.z[0] == k), n = v => A.filter(x => x.z[4] == v).length; return A.length ? medida(k == 'jug' ? 'Jugadas a favor' : 'Jugadores a favor', `${n(1)} de ${A.length}`, n(1) / A.length, null, `${n(0)} igual, ${n(-1)} en contra`) : ''; }, G = Q.filter(f => CIERRE[f].med.cal[kc]), C = [0, 1, 2, 3].map(i => G.reduce((a, f) => a.map((v, k) => v + CIERRE[f].med.cal[kc][i][k]), [0, 0, 0])), B = G.reduce((a, f) => a.map((v, k) => v + (CIERRE[f].med.br[kc]?.[k] || 0)), [0, 0, 0]);
  const V = P.map(x => x.z[5]).filter(v => v != null), cv = media(V), N = P.filter(x => x.z[7] != null).length, bt = P.length ? P.filter(x => x.z[4] > 0).length / P.length : 0, W = {}; for (const x of P) { const d = new Date(x.f + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); (W[+d] = W[+d] || []).push(x.z); }
  const me = t => E(t).replace(/-/g, '−');
  return panel('medicion', 'a12', '¿El modelo le gana al mercado?', `<div class="dos"><div>${sub('Contra la última línea antes del juego')}${cu('jug')}${cu('prop')}${nota('A favor quiere decir que publicamos mejor línea o mejor momio que el del final. Cuenta también las canceladas.')}${mas('Ver cada una', tabla(['Publicado', 'Salió', 'Final', 'Cierre'], P.sort((a, b) => b.f.localeCompare(a.f)).slice(0, 20).map(({ f, z }) => [chico(me(z[1]), fecha(f)), me(z[2]), me(z[3]), z[4] > 0 ? '<b>A favor</b>' : z[4] < 0 ? 'En contra' : 'Igual'])))}${V.length ? sub('Por semana') + tabla(['Desde el lunes', 'Apuestas', 'Unidades', 'Ventaja', 'Contra el cierre'], Object.keys(W).sort((a, b) => b - a).slice(0, 8).map(k => { const z = W[k], u = z.filter(y => y[7] != null), c = media(z.map(y => y[5]).filter(v => v != null)), e = media(z.map(y => y[6]).filter(v => v != null)); return [new Date(+k).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }), u.length, un(u.reduce((a, y) => a + y[7], 0)), e == null ? '' : pct(e), c == null ? '' : pct(c)]; })) : ''}</div>
   <div><div class="elijo" role="group" aria-label="Tipo de pronóstico">${[['fav', 'Favoritos'], ['todos', 'Jugadores'], ['piso', 'Pisos'], ['cuartos', 'Cuartos']].map(([k, t]) => `<button data-kc="${k}" aria-pressed="${k == kc}">${t}</button>`).join('')}</div>${C.map((c, i) => c[0] ? medida(['Menos de 60 %', '60 a 69 %', '70 a 79 %', '80 % o más'][i], pc(c[2] / c[0]), c[2] / c[0], c[1] / c[0], `${c[0]} ${c[0] == 1 ? 'pronóstico' : 'pronósticos'}${c[0] < 30 ? '' : `; por azar, ${rango(c[0], c[1]).map(v => Math.round(v * 100)).join(' a ')} %`}`) : '').join('') || '<p>Sin resultados todavía.</p>'}${B[0] ? `<p>Error del modelo, ${(B[1] / B[0]).toFixed(3)}; del mercado, ${(B[2] / B[0]).toFixed(3)}. Menos es mejor: decir siempre 50 % da 0.250.</p>` : ''}${V.length ? sub('¿Suerte o ventaja?') + tabla(['Medida', 'Va', 'Señal'], [['Apuestas', N, N < 100 ? 'Muy pocas' : N < 300 ? 'Todavía pocas' : 'Suficientes'], ['Contra el momio del cierre', pct(cv), cv > 0 ? 'Buena' : 'Mala'], ['Le ganan al cierre', pc(bt), bt > .6 ? 'Buena' : bt >= .5 ? 'Sin definir' : 'Mala']]) : ''}</div></div>`);
};
// lo que cabe en el azar normal: 95 de cada 100 veces el resultado cae entre estos dos porcentajes
const rango = (n, e, v = e * (1 - e / n)) => { const d = 1.96 * Math.sqrt(v); return [Math.max(0, e - d) / n, Math.min(n, e + d) / n]; };
// por mercado y por lado: con menos de 30 casos no se juzga
const fallasP = () => {
  const G = {}; let D = 0;
  for (const f of jornadas()) { const c = CIERRE[f].cat.find(c => c.k == 'todos'); if (!c?.det?.length) continue; D++; for (const d of c.det) { const m = /, (más|menos) de [\d.]+ (.+)$/.exec(d[0]); if (!m || !['ganada', 'perdida'].includes(d[1])) continue; for (const k of ['0' + m[1], '1' + m[2]]) { const g = G[k] = G[k] || [0, 0, 0, 0]; g[0]++; g[1] += d[2]; g[2] += d[1] == 'ganada'; g[3] += d[2] * (1 - d[2]); } } }
  const filas = q => Object.keys(G).filter(k => k[0] == q).sort((a, b) => G[b][0] - G[a][0]).map(k => { const [n, e, g, v] = G[k], [a, b] = rango(n, e, v), x = g / n; return [chico(q == '0' ? may(k.slice(1)) + ' de la línea' : E(may(k.slice(1))), `${n} casos${n < 30 ? ', todavía pocos' : x < a ? ', <b>por debajo</b>' : x > b ? ', por arriba' : ', normal'}`), pc(e / n), pc(x)]; }), H = ['Pronóstico', 'Esperado', 'Real'];
  return D ? panel('fallas', 'a12', '¿En qué mercados de jugador fallamos?', `<div class="dos"><div>${sub('Por lado')}${tabla(H, filas('0'))}${nota(`Todos los pronósticos de jugador de ${D == 1 ? 'la última jornada' : `las últimas ${D} jornadas`}, publicados o no. Por debajo quiere decir que falla más de lo que explica la mala suerte.`)}</div><div>${sub('Por mercado')}${tabla(H, filas('1').slice(0, 6))}${filas('1').length > 6 ? mas('Ver los demás', tabla(H, filas('1').slice(6))) : ''}</div></div>`) : '';
};
const acumulado = L => { let a = 0; const v = [0, ...L.map(x => a += x.u)], lo = Math.min(...v), hi = Math.max(...v), y = u => 8 + (hi - u) / (hi - lo || 1) * 104, x = i => i / (v.length - 1) * 400; return L.length < 2 ? '' : `<svg class="linea" viewBox="0 0 400 120" preserveAspectRatio="none" role="img" aria-label="Unidades acumuladas: ${un(a)}"><path class="cero" vector-effect="non-scaling-stroke" d="M0 ${y(0)}H400"/><path vector-effect="non-scaling-stroke" d="M${v.map((u, i) => x(i) + ' ' + y(u)).join('L')}"/></svg>`; };
const historialP = () => {
  const H = liga == 'futbol' ? F.hist.map(z => ({ jugada: z.n, partido: z.j, fecha: z.f, o: z.o, res: z.res, u: z.u })) : HIST, c = H.filter(x => ['ganada', 'perdida', 'empate'].includes(x.res)), n = (L, r) => L.filter(x => x.res == r).length, gp = L => `${n(L, 'ganada')} y ${n(L, 'perdida')}`, Pz = liga == 'futbol' ? [['Combinadas', F.comb]] : [['Combinadas', PARLEYS.filter(x => x.tipo == 'combinada')], ['Soñadores', PARLEYS.filter(x => x.tipo == 'sonador')], ['Jugadores', PARLEYS.filter(x => x.tipo == 'prop')]];
  const izq = datosT([['Jugadas', c.length ? `${gp(c)}, ${un(c.reduce((a, x) => a + (x.u || 0), 0))} unidades` : 'Sin resultados todavía'], ['Canceladas', n(H, 'cancelada')], ...Pz.map(([t, L]) => [t, L.some(x => x.res != 'pendiente') ? gp(L) : 'Sin resultados todavía'])]) + acumulado(c) + nota('Ganadas y falladas, a una unidad por jugada. Las canceladas antes del juego no suman.'), der = H.length ? tabla(['Jugada', 'Momio', 'Resultado', 'Unidades'], [...H].reverse().slice(0, 40).map(z => [chico(E(String(z.jugada).replace(/-(?=\d)/g, '−')), `${E(z.partido)}, ${fecha(z.fecha)}`), mo(z.o), RES[z.res] || E(z.res), z.u ? un(z.u) : '0'])) : '<p>Todavía no se publica ninguna jugada.</p>';
  return panel(liga == 'futbol' ? 'historial' : 'jugadashechas', 'a12', liga == 'futbol' ? 'Historial de fútbol' : 'Historial de jugadas', `<div class="dos"><div>${izq}</div><div>${der}</div></div>`);
};
const TXT = [['bien', 'Qué salió bien'], ['mal', 'Qué falló'], ['falto', 'Qué faltó contemplar'], ['sigue', 'Qué se cambia para mañana']];
const textos = t => TXT.filter(([k]) => t?.[k]?.length).map(([k, n]) => sub(n) + `<ul>${t[k].map(x => `<li>${E(x)}</li>`).join('')}</ul>`).join('');
const metodoP = () => {
  const L = t => `<ul>${t.map(x => `<li>${E(x)}</li>`).join('')}</ul>`, fu = (DIA[j.fecha]?.fuentes || []).filter(u => /^https:\/\//.test(u[1]));
  const h = liga == 'futbol' ? `<div>${sub('Simulación')}${L(F.prueba?.met || [])}</div><div>${sub('Prueba con temporadas pasadas')}${L(F.prueba?.res || [])}</div>` : `<div>${sub('Simulación')}${L(['100 mil simulaciones por partido, con ratings, puntos o récord, mercado, forma, descanso y bajas.', 'Con línea publicada: 65 % mercado, 25 % ratings y 10 % puntos (NFL) o récord (NBA).', 'Jugadores: 65 % precio de Caliente sin comisión y 35 % simulación propia, por minutos y tipo de tiro en NBA.', '400 escenarios extra mueven bajas y pesos para ver si la jugada aguanta.', 'Lo más probable se ordena por probabilidad, no por lo que paga: 70 % o más, uno por juego y sin separarse más de 10 puntos del mercado.'])}</div><div>${sub('Filtro para publicar')}${L(['Ventaja de 3 % a 8 %, ya con comisión. Más de eso suele ser error del modelo.', 'Aguanta en 60 % o más de los escenarios.', 'Nada que pague menos de −190 ni más de +150 en jugadores.', 'Un momio con más de dos horas y cuarto queda por confirmar.', 'El impacto de cada baja es estimación nuestra, no dato oficial.'])}${sub('Prueba con temporadas pasadas')}${L(['En 3,535 juegos de NFL (2014 a 2026) y 5,760 de NBA (2022 a 2026), la línea del mercado sola pronosticó mejor que mezclada con un rating de puntos.', 'Con la mezcla de 65 y 35, apostar al lado del rating acertó 49.8 % de los hándicaps; hace falta 52.4 % para no perder.', 'El rating de la prueba es más simple que el de cada día: no sabe de lesionados.', 'En esos juegos, la combinada de tres favoritos más probables salió 51 % en NBA y 52 % en NFL. Escogiendo los tres de mejor precio, 41 % y 35 %.', 'Pisos de jugador: en temporadas que el cálculo no había visto, lo que decía de 80 a 90 % salió 85 %. La dispersión del jugador ayudó; separar casa y fuera, o mirar solo la racha, no.'])}</div>`;
  return `<section class="panel vidrio a12" id="metodo">${mas('Método, límites y fuentes', `<div class="dos">${h}</div>${fu.length ? sub('Fuentes del día') + `<p>${fu.map(u => enlace(u[1], u[0])).join(', ')}.</p>` : ''}`)}${nota('Análisis informativo: es una estimación, no una garantía ni asesoría financiera. Solo mayores de 18. Si el juego te pesa: Línea de la Vida, 800 911 2000, gratis en México.')}</section>`;
};

/* ---------- pintar ---------- */
const secciones = () => {
  const y = scrollY, ab = [...$('datos').querySelectorAll('details')].map(d => d.open && d.firstElementChild.textContent).filter(Boolean), gx = $('gente')?.scrollLeft;
  $('datos').innerHTML = !j ? '' : (j.tipo == 'us' ? [probP, analisisUS, finalUS, preciosP, lecturaUS, totalUS, bonosP, cuartosP, zonasP, eldia, jugadasP, jugadoresUS, bajasUS, combinadaUS, armaP, cierreP, medicionP, fallasP, historialP, metodoP] : [probP, analisisF, finalF, preciosP, lecturaF, ambosF, totalesF, faltasF, formaF, eldia, jugadoresF, alineaF, jugadasF, bajasF, combinadaF, armaP, lideresF, historialP, metodoP]).map(f => { try { return f(); } catch (e) { console.error(f.name, e); return ''; } }).join('');
  for (const d of $('datos').querySelectorAll('details')) if (ab.includes(d.firstElementChild.textContent)) d.open = true;
  for (const f of $('datos').querySelectorAll('.tuyo')) revisa(f);
  if (gx && $('gente')) $('gente').scrollLeft = gx; tic(); if (y > 0) scrollTo({ top: y, behavior: 'instant' });
};
const revisa = f => {
  const V = [...f.querySelectorAll('select,input')].map(e => e.value.trim()), k = f.dataset.k, s = f.querySelector('[role=status]'), m = pag(V.at(-1)), l = parseFloat((V.at(-2) || '').replace(',', '.')); let q = null;
  if (V.at(-1) == '') { s.textContent = 'Escribe lo que paga y te decimos si conviene.'; return; } if (m == null) { s.textContent = 'Escribe el momio como −110, +120 o 1.90.'; return; }
  if (k[0] == 'p') { const o = j.opciones[+V[0]]; q = [o.p, 1 - o.p]; }
  else if (!(l >= 0)) { s.textContent = 'Falta la línea.'; return; }
  else if (k[0] == 'j') { const z = saca(DJ.props.find(x => x.n == fig), mk); let [a, b] = cola(z, l); if (z.piso && a > .6) { const c = 1 / (1 + Math.exp(-(z.piso[2] + z.piso[3] * Math.log(a / Math.max(1e-6, 1 - a))))), e = 1 - a - b; if (c < a) { a = c; b = Math.max(0, 1 - e - c); } } q = V[0] == 0 ? [a, b] : [b, a]; }
  else { const z = CUARTOS[j.fecha][j.r.lg + '|' + j.r.h].q[+V[0]]; if (!(l > z.d0 && l < z.d0 + z.d.length - 1)) { s.textContent = 'Esa línea no es de un cuarto de los dos equipos.'; return; } const b = z.d.reduce((a, v, i) => a + (z.d0 + i < l ? v : 0), z.baja), g = Number.isInteger(l) ? z.d[l - z.d0] || 0 : 0; q = V[1] == 0 ? [1 - b - g, b] : [b, 1 - b - g]; }
  const e = q[0] * m - q[1]; s.innerHTML = `<b>${e >= .03 && e < .08 ? 'Conviene' : ver(e)}.</b> Le damos ${pc(q[0] / (q[0] + q[1]))} y la ventaja es de ${pct(e)}.`;
};
const sube = v => { cancelAnimationFrame(cuenta); const e = $('num'), a = +e.textContent || 0, t0 = performance.now(); if (matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden) { e.textContent = v; return; } const paso = t => { const k = Math.min(1, (t - t0) / 900); e.textContent = Math.round(a + (v - a) * (1 - (1 - k) ** 3)); if (k < 1) cuenta = requestAnimationFrame(paso); }; cuenta = requestAnimationFrame(paso); };
const coloca = () => { const c = ANCHO.matches, H = $('escena').clientHeight, W = $('escena').clientWidth, bajo = !c && H <= 780, r = c ? 16 / 9 : 9 / 16, h = H + (bajo ? 32 : 0), w = Math.max(W, h * r), [x, y] = (c ? AJUSTES.pinAncho : AJUSTES.pin)[liga], e = $('pin'); e.style.left = (W - w) / 2 + w * x / 100 + 'px'; e.style.top = (bajo ? -32 : 0) + (h - Math.max(h, W / r)) / 2 + Math.max(h, W / r) * y / 100 + 'px'; };
const ficha = g => `${E(g.gana)} <span>a ${E(g.contra)}</span>`;
const pinta = () => {
  $('ligas').innerHTML = Object.keys(AJUSTES.ligas).map(k => `<button data-l="${k}" aria-pressed="${k == liga}">${svg(k)}${AJUSTES.ligas[k]}</button>`).join('');
  $('tel').classList.toggle('vacio', !j); coloca(); escena();
  const O = opcionesDia(), LF = liga == 'futbol' && F ? AJUSTES.orden.filter(l => todosF().some(x => x.f == sel.futbol && x.lg == l)) : [], S = `<select data-dia aria-label="Elegir día">${O.map(o => `<option value="${o[0]}"${o[0] == sel[liga] ? ' selected' : ''}>${E(o[1])}</option>`).join('')}</select>${LF.length > 1 ? `<select data-lg aria-label="Elegir liga"><option value="">Todas las ligas</option>${LF.map(l => `<option value="${l}"${l == lgf ? ' selected' : ''}>${E((F.ligas[l] || [l])[0])}</option>`).join('')}</select>` : ''}`;
  $('dia1').innerHTML = $('dia2').innerHTML = S;
  $('rollo').innerHTML = $('cartel').innerHTML = juegos.map((g, i) => `<button class="fila" data-n="${i}"${g == j ? ' aria-current="true"' : ''}><span>${ficha(g)}<span class="nota solo-pc">${g.final ? `Final ${g.final.map(Number).join(' a ')}` : g.va ? `Va ${g.va.map(Number).join(' a ')}` : `${fch(g.fecha)}, ${E(g.hora)} h`}</span></span><span>${pc(g.p)}</span></button>`).join('') || '<p>No hay partidos este día.</p>';
  if (!j) { $('gana').textContent = 'Sin partidos'; $('cuando').textContent = 'Todavía no hay datos de esta liga.'; $('num').textContent = '0'; $('filas').innerHTML = ''; secciones(); return; }
  const o = 1 - j.p - (j.empate || 0), v = Math.round(j.p * 100);
  sube(v); $('gana').textContent = 'de que gane ' + j.gana; $('cuando').textContent = `Contra ${j.contra}, ` + (j.final ? `terminó ${j.final.map(Number).join(' a ')}` : `${fch(j.fecha)}, ${j.hora} h`); $('avance').style.width = v + '%';
  $('pa').textContent = `${j.gana} ${v} %`; $('pb').textContent = (j.empate != null ? `Empate ${pc(j.empate)}, ` : '') + `${j.contra} ${100 - v - (j.empate != null ? Math.round(j.empate * 100) : 0)} %`; $('sede').textContent = j.casa ? 'En casa' : 'De visita';
  $('filas').innerHTML = [['duda', '¿Conviene?', conviene(j)], ['marcador', 'Marcador probable', j.marcador.map(Number).join(' a ')], ['paga', 'Paga en Caliente', j.paga == null ? 'Sin abrir' : mo(j.paga)]].map(f => `<div class="fila">${svg(f[0])}<span>${f[1]}</span><span>${E(f[2])}</span></div>`).join('') + `<div class="fila solo-pc">${svg('llegan')}<span>Cómo llegan</span><span>${j.llegan.every(Boolean) ? j.llegan.map(E).join(' y ') : 'Sin dato'}</span></div><button class="fila solo-cel" id="abre" aria-expanded="false">${svg('mas')}<span>Más partidos</span><span class="va">${juegos.length - 1}${svg('sigue')}</span></button>`;
  $('abre').onclick = () => abre(true); secciones();
};
const abre = v => { $('hoja').classList.toggle('alta', v); $('tel').classList.toggle('abierta', v); $('pin').hidden = v; $('abre')?.setAttribute('aria-expanded', v); (v ? $('cierra') : $('abre'))?.focus({ preventScroll: true }); };
// cada imagen se pide la primera vez que hace falta
const clave = () => liga + '-' + (document.body.classList.contains('noche') ? 'noche' : 'dia') + (ANCHO.matches ? '-ancho' : '');
const muestra = () => { const k = clave(); for (const i of $('escena').querySelectorAll('img')) i.classList.toggle('on', i.dataset.k == k); };
const escena = () => { const k = clave(); let e = $('escena').querySelector(`[data-k=${k}]`); if (e) return muestra(); e = new Image(); e.alt = ''; e.dataset.k = k; e.src = `escenas/${k}.webp`; $('escena').prepend(e); e.decode().catch(() => {}).then(() => e.offsetWidth && muestra()); };
const noche = v => { document.body.classList.toggle('noche', v); $('hora').setAttribute('aria-label', v ? 'Ver de día' : 'Ver de noche'); escena(); };
const porHora = () => { if (!manual) { const h = new Date().getHours(); noche(h < 7 || h >= 19); } };
const pon = async () => { await arma(); pinta(); };

/* ---------- acciones ---------- */
$('hora').onclick = () => { manual = true; noche(!document.body.classList.contains('noche')); };
$('cierra').onclick = () => abre(false);
$('ligas').onclick = async e => { const b = e.target.closest('button'); if (!b || b.dataset.l == liga) return; liga = b.dataset.l; j = null; fig = mk = ''; scrollTo({ top: 0, behavior: 'instant' }); if (liga == 'futbol') await FL; await pon(); $('ligas').querySelector(`[data-l=${liga}]`).focus({ preventScroll: true }); };
const elige = (e, cel) => { const b = e.target.closest('button'); if (!b) return; j = juegos[+b.dataset.n]; fig = mk = ''; const c = $('cartel'), y = c.scrollTop; pinta(); c.scrollTop = y; if (cel) abre(false); else c.querySelector(`[data-n="${b.dataset.n}"]`)?.focus({ preventScroll: true }); };
$('rollo').onclick = e => elige(e, true); $('cartel').onclick = e => elige(e);
$('dia1').onchange = $('dia2').onchange = e => { const s = e.target; if ('dia' in s.dataset) sel[liga] = s.value; else lgf = s.value; j = null; pon(); };
$('datos').oninput = e => { const f = e.target.closest('.tuyo'); if (!f) return; mem.set(f.dataset.k, [...f.querySelectorAll('select,input')].map(i => i.value.trim()).join('|')); revisa(f); };
$('datos').onchange = e => { if (e.target.id == 'cf') cf = e.target.value; else if (e.target.id == 'lider') lider = e.target.value; else return; const id = e.target.id; secciones(); $(id).focus({ preventScroll: true }); };
$('datos').onclick = e => {
  const q = s => e.target.closest(s); let b, foco;
  if (b = q('[data-f]')) { fig = b.dataset.f; mk = ''; foco = `[data-f="${CSS.escape(fig)}"]`; } else if (b = q('[data-m]')) { mk = b.dataset.m; foco = `[data-m="${mk}"] button`; } else if (q('[data-todos]')) { todos = !todos; foco = '[data-todos]'; } else if (b = q('[data-z]')) { lz = +b.dataset.z; foco = `[data-z="${lz}"]`; } else if (b = q('[data-kc]')) { kc = b.dataset.kc; foco = `[data-kc=${kc}]`; }
  else if (b = q('[data-b]')) { const B = boletoMio(), i = +b.dataset.i, g = b.dataset.b; if (B[g] === i) delete B[g]; else B[g] = i; mem.set('b' + liga + j.fecha, JSON.stringify(B)); foco = `[data-b="${CSS.escape(g)}"][data-i="${i}"]`; } else if (q('[data-vacia]')) { bol[liga + j.fecha] = {}; mem.set('b' + liga + j.fecha, '{}'); foco = '#arma button'; } else return;
  secciones(); $('datos').querySelector(foco)?.focus({ preventScroll: true });
};
addEventListener('keydown', e => { if (e.key.toLowerCase() == 'g' && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) $('cuadricula').hidden = !$('cuadricula').hidden; if (e.key == 'Escape' && $('hoja').classList.contains('alta')) abre(false); });
addEventListener('resize', coloca); ANCHO.onchange = () => { coloca(); escena(); };

/* ---------- arranque ---------- */
porHora(); setInterval(porHora, 60e3); setInterval(tic, 1000); pinta();
const lee = (p, f) => get(p).then(f).catch(e => console.warn('Sin ' + p, e.message));
const FL = Promise.all([lee('futbol.json', v => F = v), lee('futbol-e.json', v => FE = v)]);
(async () => {
  IDX = (await get('indice.json')).filter(f => /^\d{4}-\d\d-\d\d$/.test(f)).sort(); const h = hoy(), ant = IDX.filter(f => f < h);
  await Promise.all([...[...ant.slice(-3), ...IDX.filter(f => f >= h)].map(f => lee('dias/' + f + '.json', d => DIA[f] = d)), lee('vivo.json', v => VIVO = v), lee('cierre.json', v => CIERRE = v), lee('cuartos.json', v => CUARTOS = v), lee('historial.json', v => HIST = v), lee('parleys.json', v => PARLEYS = v), lee('zonas.json', v => ZO = v)]);
  if (liga != 'futbol') await pon();
})().catch(e => { $('gana').textContent = 'No se pudo cargar'; $('cuando').textContent = 'Recarga la página.'; console.error(e); });
}
