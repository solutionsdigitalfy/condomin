/* Prototipo Etapa 1 — Sistema de Gestión Terrazas de la Sierra.
 * Guarda todo en localStorage del navegador. En la versión en línea esto pasa a una base de datos.
 */
(function () {
  'use strict';

  var KEY = 'terrazas-sistema-v1';
  var ROLE_KEY = 'terrazas-rol';
  var MESES_N = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  var SECTORES = ['Edificio Uno', 'Edificio Dos', 'Casas'];
  var SECTORES_GASTO = ['Áreas comunes', 'Edificio Uno', 'Edificio Dos', 'Casas'];
  var CATEGORIAS = ['Vigilancia', 'Servicios', 'Servicios y operación', 'Mantenimiento', 'Electricidad', 'Jardinería', 'Limpieza', 'Ascensores', 'Bombas e hidráulica', 'Portones y accesos', 'Seguridad', 'Mejoras', 'Administrativos'];

  var S;
  var ui = { rol: 'admin', propUnidad: null, filtroSector: '', filtroEstado: '', busca: '', mesGastos: null };

  // ---------- persistencia ----------
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { S = JSON.parse(raw); return; }
    } catch (e) { /* almacenamiento no disponible: se usa la semilla en memoria */ }
    S = window.TerrazasSeed.buildSeed();
    save();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('No se pudo guardar en este navegador: ' + e.message, true); }
  }
  try { ui.rol = localStorage.getItem(ROLE_KEY) || 'admin'; } catch (e) { /* sin almacenamiento */ }

  // ---------- utilidades ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function r2(n) { return Math.round(n * 100) / 100; }
  function num(n) { return Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function usd(n) { return '$' + num(n); }
  function mesLabel(m) { return MESES_N[Number(m.slice(5)) - 1] + ' ' + m.slice(0, 4); }
  function mesCorto(m) { return MESES_N[Number(m.slice(5)) - 1].slice(0, 3) + ' ' + m.slice(2, 4); }
  function fecha(f) { return f ? f.slice(8, 10) + '/' + f.slice(5, 7) + '/' + f.slice(0, 4) : ''; }
  function hoy() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function byId(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
  function sum(arr, f) { return arr.reduce(function (a, x) { return a + (f ? f(x) : x); }, 0); }
  function tasaDe(mes) { return S.config.tasas[mes] || S.config.tasas[Object.keys(S.config.tasas).sort().pop()] || 1; }
  function toUSD(monto, moneda, tasa) { return moneda === 'Bs' ? r2(monto / tasa) : r2(monto); }

  function toast(msg, err) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.className = 'toast show' + (err ? ' err' : '');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = 'toast'; }, 3200);
  }

  // ---------- cálculos ----------
  function mesesConGastos() {
    var set = {}; S.gastos.forEach(function (g) { set[g.mes] = 1; });
    return Object.keys(set).sort();
  }
  function planilla(mes) {
    var items = S.gastos.filter(function (g) { return g.mes === mes; });
    var sub = r2(sum(items, function (g) { return g.montoUSD; }));
    var adm = r2(sub * S.config.admin), res = r2(sub * S.config.reserva);
    // Total = subtotal × (1 + adm + reserva), redondeado una sola vez, igual que las planillas del informe.
    return { items: items, subtotal: sub, admin: adm, reserva: res, total: r2(sub * (1 + S.config.admin + S.config.reserva)) };
  }
  function cargosDe(uid) { return S.cargos.filter(function (c) { return c.unidadId === uid; }); }
  function pagosDe(uid) { return S.pagos.filter(function (p) { return p.unidadId === uid; }); }
  function saldo(uid) { return r2(sum(cargosDe(uid), function (c) { return c.monto; }) - sum(pagosDe(uid), function (p) { return p.montoUSD; })); }
  function ultimaCuota(uid) {
    var c = cargosDe(uid).filter(function (k) { return k.tipo === 'ordinaria'; }).sort(function (a, b) { return a.mes < b.mes ? 1 : -1; })[0];
    return c ? c.monto : 0;
  }
  function estado(uid) {
    var s = saldo(uid);
    if (s <= 0.01) return { k: 'aldia', t: 'Al día' };
    if (s <= ultimaCuota(uid) + 0.01) return { k: 'pend', t: 'Pendiente' };
    return { k: 'moroso', t: 'Moroso' };
  }
  // Aplica los pagos de cada unidad a sus cuotas más antiguas primero; devuelve lo cobrado por mes de cuota.
  function cobradoPorMes() {
    var out = {};
    S.unidades.forEach(function (u) {
      var disp = sum(pagosDe(u.id), function (p) { return p.montoUSD; });
      cargosDe(u.id).sort(function (a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; }).forEach(function (c) {
        var ap = Math.max(0, Math.min(disp, c.monto));
        disp -= ap;
        out[c.mes] = (out[c.mes] || 0) + ap;
      });
    });
    return out;
  }
  function resumen() {
    var deuda = 0, morosos = 0, aldia = 0, porSector = {};
    SECTORES.forEach(function (s) { porSector[s] = { unidades: 0, deuda: 0, morosos: 0 }; });
    S.unidades.forEach(function (u) {
      var s = saldo(u.id), e = estado(u.id);
      var ps = porSector[u.sector] || (porSector[u.sector] = { unidades: 0, deuda: 0, morosos: 0 });
      ps.unidades++;
      if (s > 0) { deuda += s; ps.deuda += s; }
      if (e.k === 'moroso') { morosos++; ps.morosos++; }
      if (e.k === 'aldia') aldia++;
    });
    var facturado = r2(sum(S.cargos, function (c) { return c.monto; }));
    var cobrado = r2(sum(S.pagos, function (p) { return p.montoUSD; }));
    var reserva = r2(sum(mesesConGastos(), function (m) { return planilla(m).reserva; }));
    return { deuda: r2(deuda), morosos: morosos, aldia: aldia, porSector: porSector, facturado: facturado, cobrado: cobrado, reserva: reserva };
  }

  // ---------- vistas ----------
  var main = function () { return document.getElementById('main'); };
  var soloAdmin = function () { return ui.rol === 'admin'; };

  function setActiveNav(view) {
    document.querySelectorAll('nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-view') === view); });
  }

  function vPanel() {
    var r = resumen();
    var meses = mesesConGastos();
    var ult = meses[meses.length - 1];
    var p = planilla(ult);
    var pct = (r.facturado ? Math.round(r.cobrado / r.facturado * 1000) / 10 : 0).toLocaleString('es-VE');
    var cob = cobradoPorMes();
    var maxBar = Math.max.apply(null, meses.map(function (m) { return Math.max(planilla(m).total, cob[m] || 0); }).concat([1]));

    var bars = meses.map(function (m) {
      var g = planilla(m).total;
      var c = r2(sum(S.cargos.filter(function (x) { return x.mes === m; }), function (x) { return x.monto; }));
      var cobradoMes = r2(cob[m] || 0);
      return '<div class="bar-col" title="' + esc(mesLabel(m)) + ': gastos ' + usd(g) + ' · cobrado de la cuota ' + usd(cobradoMes) + ' de ' + usd(c) + '">' +
        '<div class="bars"><span class="b g" style="height:' + (g / maxBar * 100).toFixed(1) + '%"></span>' +
        '<span class="b c" style="height:' + (cobradoMes / maxBar * 100).toFixed(1) + '%"></span></div>' +
        '<div class="bl">' + mesCorto(m) + '</div></div>';
    }).join('');

    var sectores = Object.keys(r.porSector).map(function (s) {
      var x = r.porSector[s];
      return '<tr><td>' + esc(s) + '</td><td class="n">' + x.unidades + '</td><td class="n">' + x.morosos + '</td><td class="n">' + usd(x.deuda) + '</td></tr>';
    }).join('');

    var top = S.unidades.map(function (u) { return { u: u, s: saldo(u.id) }; }).filter(function (x) { return x.s > 0.01; })
      .sort(function (a, b) { return b.s - a.s; }).slice(0, 8)
      .map(function (x) { return '<tr class="link" data-go="#unidad/' + x.u.id + '"><td>' + esc(x.u.codigo) + '</td><td>' + esc(x.u.propietario) + '</td><td class="n">' + usd(x.s) + '</td></tr>'; }).join('');

    return '<h1>Panel general</h1>' +
      '<div class="cards">' +
      card('Unidades', S.unidades.length, r.aldia + ' al día') +
      card('Cobranza acumulada', pct + '%', usd(r.cobrado) + ' de ' + usd(r.facturado)) +
      card('Unidades morosas', r.morosos, 'deben más de un mes', r.morosos ? 'warn' : '') +
      card('Deuda por cobrar', usd(r.deuda), 'saldo de todas las unidades', r.deuda ? 'warn' : '') +
      card('Gastos ' + mesLabel(ult), usd(p.total), 'con 10% adm. y 30% reserva') +
      card('Fondo de reserva', usd(r.reserva), 'acumulado del año (30%)') +
      '</div>' +
      '<div class="grid2">' +
      '<section class="panel"><h2>Gastos del mes vs. cobro de su cuota</h2><div class="legend"><span class="dot g"></span>Gastos (total planilla) <span class="dot c"></span>Cobrado de la cuota del mes</div><div class="chart">' + bars + '</div></section>' +
      '<section class="panel"><h2>Deuda por sector</h2><table><thead><tr><th>Sector</th><th class="n">Unidades</th><th class="n">Morosas</th><th class="n">Deuda</th></tr></thead><tbody>' + sectores + '</tbody></table>' +
      '<h2 style="margin-top:16px">Mayores saldos pendientes</h2><table><tbody>' + (top || '<tr><td>Sin deudas pendientes.</td></tr>') + '</tbody></table></section>' +
      '</div>';
  }
  function card(k, v, d, cls) { return '<div class="card ' + (cls || '') + '"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div><div class="d">' + esc(d) + '</div></div>'; }

  function vUnidades() {
    var lista = S.unidades.filter(function (u) {
      if (ui.filtroSector && u.sector !== ui.filtroSector) return false;
      if (ui.filtroEstado && estado(u.id).k !== ui.filtroEstado) return false;
      if (ui.busca) {
        var q = ui.busca.toLowerCase();
        if ((u.codigo + ' ' + u.propietario + ' ' + u.inquilino).toLowerCase().indexOf(q) < 0) return false;
      }
      return true;
    });
    var rows = lista.map(function (u) {
      var e = estado(u.id), s = saldo(u.id);
      return '<tr class="link" data-go="#unidad/' + u.id + '"><td><b>' + esc(u.codigo) + '</b></td><td>' + esc(u.sector) + '</td><td>' + esc(u.propietario) + '</td><td>' + esc(u.inquilino || '—') + '</td><td class="n">' + usd(s) + '</td><td><span class="tag ' + e.k + '">' + e.t + '</span></td></tr>';
    }).join('');
    var opt = function (v, t, cur) { return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(t) + '</option>'; };
    return '<h1>Unidades y estados de cuenta</h1>' +
      '<div class="toolbar">' +
      '<input id="busca" type="search" placeholder="Buscar por unidad o nombre" value="' + esc(ui.busca) + '">' +
      '<select id="fSector">' + opt('', 'Todos los sectores', ui.filtroSector) + SECTORES.map(function (s) { return opt(s, s, ui.filtroSector); }).join('') + '</select>' +
      '<select id="fEstado">' + opt('', 'Todos los estados', ui.filtroEstado) + opt('aldia', 'Al día', ui.filtroEstado) + opt('pend', 'Pendiente (hasta una cuota)', ui.filtroEstado) + opt('moroso', 'Moroso', ui.filtroEstado) + '</select>' +
      '<span class="muted">' + lista.length + ' de ' + S.unidades.length + ' unidades</span>' +
      '</div>' +
      '<section class="panel flush"><table><thead><tr><th>Unidad</th><th>Sector</th><th>Propietario</th><th>Inquilino</th><th class="n">Saldo</th><th>Estado</th></tr></thead><tbody>' + rows + '</tbody></table></section>';
  }

  function estadoCuenta(u) {
    var movs = cargosDe(u.id).map(function (c) { return { f: c.fecha, d: c.concepto, cargo: c.monto, abono: 0 }; })
      .concat(pagosDe(u.id).map(function (p) {
        var det = p.moneda === 'Bs' ? ' (Bs. ' + num(p.monto) + ' a ' + num(p.tasa) + ')' : p.moneda === 'USDT' ? ' (USDT)' : '';
        return { f: p.fecha, d: 'Pago ' + (p.referencia ? 'ref. ' + p.referencia : '') + det, cargo: 0, abono: p.montoUSD };
      }))
      .sort(function (a, b) { return a.f < b.f ? -1 : a.f > b.f ? 1 : b.cargo - a.cargo; });
    var bal = 0;
    var rows = movs.map(function (m) {
      bal = r2(bal + m.cargo - m.abono);
      return '<tr><td>' + fecha(m.f) + '</td><td>' + esc(m.d) + '</td><td class="n">' + (m.cargo ? usd(m.cargo) : '') + '</td><td class="n">' + (m.abono ? usd(m.abono) : '') + '</td><td class="n"><b>' + usd(bal) + '</b></td></tr>';
    }).join('');
    return '<table><thead><tr><th>Fecha</th><th>Concepto</th><th class="n">Cargo</th><th class="n">Abono</th><th class="n">Saldo</th></tr></thead><tbody>' + (rows || '<tr><td colspan="5">Sin movimientos.</td></tr>') + '</tbody></table>';
  }

  function vUnidad(id) {
    var u = byId(S.unidades, id);
    if (!u) return '<p>Unidad no encontrada.</p>';
    var e = estado(u.id), s = saldo(u.id);
    var form = soloAdmin() ?
      '<section class="panel"><h2>Registrar pago de esta unidad</h2>' + formPago(u.id) + '</section>' +
      '<section class="panel"><h2>Datos de la unidad</h2><form data-form="unidad" data-id="' + u.id + '" class="form">' +
      field('Propietario', '<input name="propietario" required value="' + esc(u.propietario) + '">') +
      field('Inquilino', '<input name="inquilino" value="' + esc(u.inquilino) + '">') +
      field('Teléfono', '<input name="telefono" value="' + esc(u.telefono) + '">') +
      field('Correo', '<input name="email" type="email" value="' + esc(u.email) + '">') +
      '<button class="btn">Guardar datos</button></form></section>' : '';
    return '<a href="#unidades" class="back">← Unidades</a>' +
      '<h1>' + esc(u.codigo) + ' · ' + esc(u.sector) + '</h1>' +
      '<div class="cards">' + card('Propietario', u.propietario, u.inquilino ? 'Inquilino: ' + u.inquilino : 'Sin inquilino') +
      card('Saldo', usd(s), s > 0 ? 'por pagar' : s < 0 ? 'a favor' : 'sin deuda', s > 0.01 ? 'warn' : '') +
      card('Estado', e.t, 'cuota actual ' + usd(ultimaCuota(u.id))) + '</div>' +
      '<div class="grid2 wide-left"><section class="panel"><h2>Estado de cuenta</h2>' + estadoCuenta(u) + '</section><div>' + form + '</div></div>';
  }

  function field(label, input) { return '<label class="fl"><span>' + esc(label) + '</span>' + input + '</label>'; }

  function unidadOptions(sel) {
    return S.unidades.map(function (u) { return '<option value="' + u.id + '"' + (u.id === sel ? ' selected' : '') + '>' + esc(u.codigo + ' — ' + u.propietario) + '</option>'; }).join('');
  }

  function formPago(uid) {
    var t = tasaDe(hoy().slice(0, 7));
    return '<form data-form="pago" class="form">' +
      (uid ? '<input type="hidden" name="unidadId" value="' + uid + '">' : field('Unidad', '<select name="unidadId" required>' + unidadOptions() + '</select>')) +
      '<div class="row">' + field('Fecha', '<input type="date" name="fecha" required value="' + hoy() + '">') +
      field('Moneda', '<select name="moneda"><option>USD</option><option>Bs</option><option>USDT</option></select>') + '</div>' +
      '<div class="row">' + field('Monto', '<input type="number" name="monto" step="0.01" min="0.01" required>') +
      field('Tasa Bs./$', '<input type="number" name="tasa" step="0.01" min="0.01" value="' + t + '">') + '</div>' +
      field('Referencia', '<input name="referencia" placeholder="Nº de Zelle, Pago Móvil, transferencia…">') +
      field('Nota', '<input name="nota" placeholder="Opcional">') +
      '<button class="btn">Registrar pago</button></form>';
  }

  function vCobranza() {
    var recientes = S.pagos.slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).slice(0, 25).map(function (p) {
      var u = byId(S.unidades, p.unidadId);
      return '<tr><td>' + fecha(p.fecha) + '</td><td>' + esc(u ? u.codigo : '?') + '</td><td>' + esc(p.moneda) + '</td><td class="n">' + (p.moneda === 'Bs' ? 'Bs. ' + num(p.monto) : num(p.monto)) + '</td><td class="n">' + usd(p.montoUSD) + '</td><td>' + esc(p.referencia) + '</td></tr>';
    }).join('');
    var meses = mesesConGastos();
    var cargados = {}; S.cargos.forEach(function (c) { if (c.tipo === 'ordinaria') cargados[c.mes] = 1; });
    var sinCuota = meses.filter(function (m) { return !cargados[m]; });
    var extra = S.extraordinarios.map(function (x) {
      return '<tr><td>' + fecha(x.fecha) + '</td><td>' + esc(x.concepto) + '<div class="muted small">' + esc(x.destino || '') + (x.nota ? ' · ' + esc(x.nota) : '') + '</div></td><td>' + esc(x.moneda) + '</td><td class="n">' + usd(x.montoUSD) + '</td></tr>';
    }).join('');

    var admin = soloAdmin() ?
      '<div class="grid3">' +
      '<section class="panel"><h2>Registrar pago</h2>' + formPago() + '</section>' +
      '<section class="panel"><h2>Generar cuotas del mes</h2>' +
      '<p class="muted small">La cuota ordinaria de cada unidad es el total de la planilla del mes (gastos + ' + Math.round(S.config.admin * 100) + '% adm. + ' + Math.round(S.config.reserva * 100) + '% reserva) dividido entre ' + S.unidades.length + ' unidades.</p>' +
      (sinCuota.length ? '<form data-form="cuotas" class="form">' + field('Mes', '<select name="mes">' + sinCuota.map(function (m) { return '<option value="' + m + '">' + mesLabel(m) + ' — planilla ' + usd(planilla(m).total) + '</option>'; }).join('') + '</select>') + '<button class="btn">Generar cuotas</button></form>'
        : '<p class="muted small">Todos los meses con gastos ya tienen cuotas generadas. Registra los gastos de un mes nuevo para poder generar sus cuotas.</p>') +
      '<h2 style="margin-top:16px">Cuota especial</h2>' +
      '<form data-form="especial" class="form">' + field('Concepto', '<input name="concepto" required placeholder="Ej.: Impermeabilización techo Edif. 2">') +
      '<div class="row">' + field('Monto total ($)', '<input type="number" name="total" step="0.01" min="0.01" required>') +
      field('Repartir entre', '<select name="sector"><option value="">Todas las unidades</option>' + SECTORES.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select>') + '</div>' +
      '<button class="btn">Cargar cuota especial</button></form></section>' +
      '<section class="panel"><h2>Ingreso extraordinario</h2><p class="muted small">Recuperaciones de deuda, donaciones u otros ingresos que no son cuotas.</p>' +
      '<form data-form="extra" class="form">' + field('Concepto', '<input name="concepto" required>') +
      '<div class="row">' + field('Fecha', '<input type="date" name="fecha" required value="' + hoy() + '">') + field('Moneda', '<select name="moneda"><option>USD</option><option>USDT</option><option>Bs</option></select>') + '</div>' +
      '<div class="row">' + field('Monto', '<input type="number" name="monto" step="0.01" min="0.01" required>') + field('Tasa Bs./$', '<input type="number" name="tasa" step="0.01" value="' + tasaDe(hoy().slice(0, 7)) + '">') + '</div>' +
      field('Destino', '<input name="destino" placeholder="En qué se usará">') +
      '<button class="btn">Registrar ingreso</button></form></section>' +
      '</div>' : '';

    return '<h1>Cobranza</h1>' + admin +
      '<div class="grid2"><section class="panel flush"><h2 class="pad">Últimos pagos registrados</h2><table><thead><tr><th>Fecha</th><th>Unidad</th><th>Moneda</th><th class="n">Monto</th><th class="n">Equiv. $</th><th>Referencia</th></tr></thead><tbody>' + recientes + '</tbody></table></section>' +
      '<section class="panel flush"><h2 class="pad">Ingresos extraordinarios</h2><table><thead><tr><th>Fecha</th><th>Concepto</th><th>Moneda</th><th class="n">Equiv. $</th></tr></thead><tbody>' + (extra || '<tr><td colspan="4">Sin registros.</td></tr>') + '</tbody></table></section></div>';
  }

  function vGastos() {
    var meses = mesesConGastos();
    var mes = ui.mesGastos && meses.indexOf(ui.mesGastos) >= 0 ? ui.mesGastos : meses[meses.length - 1];
    var p = planilla(mes);
    var porCat = {};
    p.items.forEach(function (g) { porCat[g.categoria] = (porCat[g.categoria] || 0) + g.montoUSD; });
    var cats = Object.keys(porCat).sort(function (a, b) { return porCat[b] - porCat[a]; }).map(function (c) {
      return '<div class="catrow"><span>' + esc(c) + '</span><span class="catbar"><i style="width:' + (porCat[c] / p.subtotal * 100).toFixed(1) + '%"></i></span><b>' + usd(porCat[c]) + '</b></div>';
    }).join('');
    var rows = p.items.slice().sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; }).map(function (g) {
      return '<tr><td>' + fecha(g.fecha) + '</td><td>' + esc(g.descripcion) + (g.proveedor ? '<div class="muted small">' + esc(g.proveedor) + '</div>' : '') + '</td><td>' + esc(g.categoria) + '</td><td>' + esc(g.sector) + '</td><td class="n">' + usd(g.montoUSD) + '</td>' +
        (soloAdmin() ? '<td><button class="lnk" data-del-gasto="' + g.id + '" title="Eliminar">✕</button></td>' : '') + '</tr>';
    }).join('');
    var sel = '<select id="mesGastos">' + meses.map(function (m) { return '<option value="' + m + '"' + (m === mes ? ' selected' : '') + '>' + mesLabel(m) + '</option>'; }).join('') + '</select>';
    var form = soloAdmin() ? '<section class="panel"><h2>Registrar gasto</h2><form data-form="gasto" class="form">' +
      field('Descripción', '<input name="descripcion" required>') +
      field('Proveedor', '<input name="proveedor">') +
      '<div class="row">' + field('Fecha', '<input type="date" name="fecha" required value="' + hoy() + '">') + field('Categoría', '<select name="categoria">' + CATEGORIAS.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select>') + '</div>' +
      '<div class="row">' + field('Sector', '<select name="sector">' + SECTORES_GASTO.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select>') + field('Moneda', '<select name="moneda"><option>USD</option><option>Bs</option><option>USDT</option></select>') + '</div>' +
      '<div class="row">' + field('Monto', '<input type="number" name="monto" step="0.01" min="0.01" required>') + field('Tasa Bs./$', '<input type="number" name="tasa" step="0.01" value="' + tasaDe(hoy().slice(0, 7)) + '">') + '</div>' +
      '<button class="btn">Registrar gasto</button></form></section>' : '';

    return '<h1>Gastos y planilla mensual</h1>' +
      '<div class="toolbar">' + sel + '<span class="muted">' + p.items.length + ' partidas</span></div>' +
      '<div class="cards">' + card('Subtotal partidas', usd(p.subtotal), mesLabel(mes)) + card('Administración ' + Math.round(S.config.admin * 100) + '%', usd(p.admin), '') +
      card('Fondo de reserva ' + Math.round(S.config.reserva * 100) + '%', usd(p.reserva), '') + card('Total del mes', usd(p.total), 'cuota ' + usd(p.total / S.unidades.length) + ' por unidad', 'accent') + '</div>' +
      '<div class="grid2 wide-left"><section class="panel flush"><table><thead><tr><th>Fecha</th><th>Descripción</th><th>Categoría</th><th>Sector</th><th class="n">Monto</th>' + (soloAdmin() ? '<th></th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table></section>' +
      '<div><section class="panel"><h2>Por categoría</h2>' + cats + '</section>' + form + '</div></div>';
  }

  function vConfig() {
    if (!soloAdmin()) return '<h1>Configuración</h1><p>Disponible solo para la administración.</p>';
    var tasas = Object.keys(S.config.tasas).sort().map(function (m) {
      return field(mesLabel(m), '<input type="number" step="0.01" min="0.01" name="tasa_' + m + '" value="' + S.config.tasas[m] + '">');
    }).join('');
    return '<h1>Configuración</h1><div class="grid2">' +
      '<section class="panel"><h2>Reglas de distribución</h2><form data-form="config" class="form">' +
      '<div class="row">' + field('Administración (%)', '<input type="number" name="admin" step="0.1" min="0" value="' + r2(S.config.admin * 100) + '">') +
      field('Fondo de reserva (%)', '<input type="number" name="reserva" step="0.1" min="0" value="' + r2(S.config.reserva * 100) + '">') + '</div>' +
      '<h2 style="margin-top:12px">Tasa Bs./$ por mes</h2><div class="tasas">' + tasas + '</div>' +
      '<button class="btn">Guardar configuración</button></form></section>' +
      '<div><section class="panel"><h2>Exportar datos (Excel / CSV)</h2><p class="muted small">El condominio puede descargar toda su información en cualquier momento.</p>' +
      '<div class="btns"><button class="btn ghost" data-export="unidades">Unidades y saldos</button><button class="btn ghost" data-export="pagos">Pagos</button><button class="btn ghost" data-export="cargos">Cuotas</button><button class="btn ghost" data-export="gastos">Gastos</button></div></section>' +
      '<section class="panel"><h2>Importar listado maestro de unidades</h2><p class="muted small">CSV con columnas: <code>sector;codigo;propietario;inquilino;telefono;email</code>. Solo <b>sector</b> y <b>codigo</b> son obligatorios: las unidades sin propietario quedan "Por asignar" y se completan después. Reemplaza las unidades de ejemplo y borra sus cuotas y pagos de ejemplo. Los gastos se conservan.</p>' +
      '<div class="btns" style="margin-bottom:10px"><button class="btn ghost" data-export="plantilla">Descargar plantilla (CSV)</button></div>' +
      '<input type="file" id="importCsv" accept=".csv,text/csv"></section>' +
      '<section class="panel"><h2>Datos de demostración</h2><p class="muted small">Vuelve a cargar los datos iniciales (gastos del informe y cobranza de ejemplo). Se pierde lo registrado.</p><button class="btn danger" data-reset>Restablecer demo</button></section></div></div>';
  }

  function vPropietario() {
    var u = byId(S.unidades, ui.propUnidad) || S.unidades[0];
    ui.propUnidad = u.id;
    var r = resumen();
    var meses = mesesConGastos(), ult = meses[meses.length - 1], p = planilla(ult);
    var s = saldo(u.id);
    return '<div class="preview">Vista previa del portal del propietario (Etapa 2). Elige una unidad para ver lo que vería su dueño: <select id="propSel">' + unidadOptions(u.id) + '</select></div>' +
      '<h1>Hola, ' + esc(u.propietario.split(' ')[0]) + '</h1><p class="muted">Unidad ' + esc(u.codigo) + ' · ' + esc(u.sector) + '</p>' +
      '<div class="cards">' + card('Tu saldo', usd(s), s > 0.01 ? 'por pagar' : 'estás al día', s > 0.01 ? 'warn' : 'ok') + card('Cuota de ' + mesLabel(ult), usd(ultimaCuota(u.id)), '') +
      card('Gastos del condominio en ' + mesLabel(ult), usd(p.total), 'incluye administración y reserva') + card('Cobranza general', (r.facturado ? Math.round(r.cobrado / r.facturado * 100) : 0) + '%', 'de lo facturado en el año') + '</div>' +
      '<section class="panel"><h2>Tu estado de cuenta</h2>' + estadoCuenta(u) + '</section>';
  }

  // ---------- caso de demostración ----------
  var MES_CASO = '2026-11';
  var GASTOS_CASO = [
    ['2026-11-05', 'Vigilancia', 'Áreas comunes', 'Vigilancia 1ra quincena', 988.00],
    ['2026-11-20', 'Vigilancia', 'Áreas comunes', 'Vigilancia 2da quincena', 988.00],
    ['2026-11-08', 'Servicios', 'Edificio Uno', 'Gas Edif. 1', 205.00],
    ['2026-11-08', 'Servicios', 'Edificio Dos', 'Gas Edif. 2', 130.00],
    ['2026-11-15', 'Jardinería', 'Áreas comunes', 'Jardinería', 350.00],
    ['2026-11-10', 'Servicios', 'Áreas comunes', 'CANTV / internet / chip', 52.27],
    ['2026-11-25', 'Administrativos', 'Áreas comunes', 'Contabilidad y conciliación de octubre', 110.00]
  ];
  function caso() { if (!S.caso) S.caso = { hechos: {}, activo: false }; return S.caso; }
  // Unidades protagonistas: la de mayor deuda y la primera casa al día.
  function protagonistas() {
    var moroso = S.unidades.map(function (u) { return { u: u, s: saldo(u.id) }; }).sort(function (a, b) { return b.s - a.s; })[0].u;
    var puntual = S.unidades.filter(function (u) { return u.sector === 'Casas' && estado(u.id).k === 'aldia'; })[0] ||
      S.unidades.filter(function (u) { return estado(u.id).k === 'aldia'; })[0] || S.unidades[0];
    var c = caso();
    if (!c.moroso || !byId(S.unidades, c.moroso)) c.moroso = moroso.id;
    if (!c.puntual || !byId(S.unidades, c.puntual)) c.puntual = puntual.id;
    return { moroso: byId(S.unidades, c.moroso), puntual: byId(S.unidades, c.puntual) };
  }
  function setRol(r) { ui.rol = r; try { localStorage.setItem(ROLE_KEY, r); } catch (e) { /* sin almacenamiento */ } }

  var PASOS = [
    { t: 'Panorama del condominio', g: 'Así ve la administración el condominio hoy: cobranza acumulada, unidades morosas, deuda por sector y fondo de reserva. Los gastos de enero a octubre son los del informe de gestión 2026 y cuadran al céntimo.',
      run: function () { setRol('admin'); return '#panel'; } },
    { t: 'Cargar los gastos de noviembre', g: 'La administración registra los gastos del mes (vigilancia, gas, jardinería, internet, contabilidad). El sistema arma solo la planilla: subtotal, 10% de administración, 30% de fondo de reserva y total.',
      run: function () {
        setRol('admin');
        if (!S.gastos.some(function (g) { return g.mes === MES_CASO; })) {
          GASTOS_CASO.forEach(function (x) { handlers.gasto({ fecha: x[0], categoria: x[1], sector: x[2], descripcion: x[3], proveedor: '', moneda: 'USD', monto: String(x[4]), tasa: String(tasaDe(MES_CASO)) }); });
        }
        ui.mesGastos = MES_CASO; return '#gastos';
      } },
    { t: 'Generar las cuotas del mes', g: 'Con un clic, la planilla de noviembre se convierte en la cuota de cada una de las 150 unidades. No hay que calcular nada a mano ni pasar montos a otra hoja.',
      run: function () {
        setRol('admin');
        if (!S.gastos.some(function (g) { return g.mes === MES_CASO; })) PASOS[1].run(); // si se saltó el paso 2
        if (!S.cargos.some(function (c) { return c.tipo === 'ordinaria' && c.mes === MES_CASO; })) handlers.cuotas({ mes: MES_CASO });
        return '#unidad/' + protagonistas().puntual.id;
      } },
    { t: 'Un propietario paga en bolívares', g: function () { var p = protagonistas().puntual; return p.codigo + ' (' + p.propietario + ') paga la cuota de noviembre por Pago Móvil. Se registra el monto en Bs. con la tasa del día y el sistema lo convierte a dólares: su estado de cuenta queda en cero.'; },
      run: function () {
        setRol('admin');
        var p = protagonistas().puntual, s = saldo(p.id);
        if (s > 0.01 && !caso().pagoPuntual) {
          var t = tasaDe('2026-12');
          handlers.pago({ unidadId: p.id, fecha: '2026-12-02', moneda: 'Bs', monto: String(r2(s * t)), tasa: String(t), referencia: 'PM-DEMO-001', nota: 'Caso demo' });
          caso().pagoPuntual = true;
        }
        return '#unidad/' + p.id;
      } },
    { t: 'Un moroso hace un abono', g: function () { var m = protagonistas().moroso; return m.codigo + ' es la unidad con mayor deuda. Hoy abona $50 por Zelle: el abono se descuenta de sus cuotas más antiguas y el saldo baja, pero sigue marcada como morosa hasta ponerse al día.'; },
      run: function () {
        setRol('admin');
        var m = protagonistas().moroso;
        if (!caso().abonoMoroso) {
          handlers.pago({ unidadId: m.id, fecha: '2026-12-03', moneda: 'USD', monto: '50', tasa: String(tasaDe('2026-12')), referencia: 'ZELLE-DEMO-002', nota: 'Abono parcial (caso demo)' });
          caso().abonoMoroso = true;
        }
        return '#unidad/' + m.id;
      } },
    { t: 'Cuota especial solo para Casas', g: 'Una reparación que solo beneficia a un sector (por ejemplo, la bomba de agua de las Casas, $380) se reparte únicamente entre las 38 casas: $10 cada una. Los apartamentos no pagan nada de esto.',
      run: function () {
        setRol('admin');
        if (!caso().especial) { handlers.especial({ concepto: 'Reparación bomba de agua Casas (ejemplo)', total: '380', sector: 'Casas' }); caso().especial = true; }
        ui.filtroSector = 'Casas'; ui.filtroEstado = ''; ui.busca = ''; return '#unidades';
      } },
    { t: 'Lo que ve la Junta', g: 'La Junta entra con su propio usuario y ve los mismos indicadores en tiempo real, pero en modo consulta: no puede registrar ni modificar movimientos.',
      run: function () { setRol('junta'); ui.filtroSector = ''; return '#panel'; } },
    { t: 'Lo que ve cada propietario', g: function () { var p = protagonistas().puntual; return 'Esto corresponde a la Etapa 2: ' + p.propietario + ' entra con su usuario y ve solo su estado de cuenta, además de los indicadores generales del condominio. Nunca ve los datos de otros vecinos.'; },
      run: function () { setRol('prop'); ui.propUnidad = protagonistas().puntual.id; return '#propietario'; } },
    { t: 'Los datos son del condominio', g: 'En cualquier momento la administración descarga toda la información a Excel: unidades y saldos, pagos, cuotas y gastos. Y el listado real de unidades se carga desde una plantilla, aunque todavía no estén todos los propietarios.',
      run: function () { setRol('admin'); return '#config'; } }
  ];
  function textoPaso(p) { return typeof p.g === 'function' ? p.g() : p.g; }
  function siguientePaso() { for (var i = 0; i < PASOS.length; i++) if (!caso().hechos[i]) return i; return PASOS.length; }
  function ejecutarPaso(i) {
    var c = caso(); c.activo = true;
    var dest = PASOS[i].run();
    c.hechos[i] = true; c.actual = i; save();
    if (location.hash === dest) render(); else location.hash = dest;
    window.scrollTo(0, 0);
  }

  function vCaso() {
    protagonistas();
    var nxt = siguientePaso();
    var items = PASOS.map(function (p, i) {
      var hecho = caso().hechos[i];
      return '<li class="paso' + (hecho ? ' hecho' : '') + (i === nxt ? ' prox' : '') + '"><div class="pn">' + (hecho ? '✓' : i + 1) + '</div><div class="pb"><b>' + esc(p.t) + '</b><p>' + esc(textoPaso(p)) + '</p></div>' +
        '<button class="btn' + (hecho ? ' ghost' : '') + '" data-paso="' + i + '">' + (hecho ? 'Ver de nuevo' : 'Ejecutar paso') + '</button></li>';
    }).join('');
    return '<h1>Caso de demostración: noviembre en Terrazas de la Sierra</h1>' +
      '<p class="muted">Guion para presentar el sistema a la Junta. Cada botón hace la acción con datos preparados y abre la pantalla del resultado; la barra inferior permite avanzar desde cualquier pantalla. Los gastos de noviembre son de ejemplo, basados en los de octubre.</p>' +
      '<div class="toolbar"><button class="btn" data-paso="' + Math.min(nxt, PASOS.length - 1) + '">' + (nxt === 0 ? 'Comenzar el caso' : nxt >= PASOS.length ? 'Repetir el último paso' : 'Continuar: paso ' + (nxt + 1)) + '</button>' +
      '<button class="btn ghost" data-caso-reset>Reiniciar caso (vuelve a los datos iniciales)</button></div>' +
      '<ol class="pasos">' + items + '</ol>';
  }
  function barraCaso() {
    var bar = document.getElementById('casoBar');
    var c = caso();
    if (!c.activo || location.hash === '#caso') { bar.className = 'casobar'; bar.innerHTML = ''; return; }
    var nxt = siguientePaso(), cur = c.actual == null ? 0 : c.actual;
    bar.className = 'casobar show';
    bar.innerHTML = '<span><b>Caso demo · paso ' + (cur + 1) + ' de ' + PASOS.length + ':</b> ' + esc(PASOS[cur].t) + '</span>' +
      '<span class="cb-guion">' + esc(textoPaso(PASOS[cur])) + '</span>' +
      '<span class="cb-btns"><a href="#caso" data-caso-guion>Guion</a>' + (nxt < PASOS.length ? '<button data-paso="' + nxt + '">Siguiente ▸</button>' : '<button data-caso-fin>Terminar</button>') + '</span>';
  }

  // ---------- render ----------
  function render() {
    document.body.className = 'rol-' + ui.rol;
    var h = location.hash || '#panel';
    var parts = h.slice(1).split('/');
    var view = parts[0];
    if (ui.rol === 'prop' && view !== 'caso') { view = 'propietario'; }
    var html;
    switch (view) {
      case 'caso': html = vCaso(); break;
      case 'unidades': html = vUnidades(); break;
      case 'unidad': html = vUnidad(parts[1]); view = 'unidades'; break;
      case 'cobranza': html = vCobranza(); break;
      case 'gastos': html = vGastos(); break;
      case 'config': html = vConfig(); break;
      case 'propietario': html = vPropietario(); break;
      default: html = vPanel(); view = 'panel';
    }
    main().innerHTML = html;
    setActiveNav(view);
    var rs = document.getElementById('rol'); if (rs) rs.value = ui.rol;
    barraCaso();
  }

  // ---------- acciones ----------
  function formData(form) { var o = {}; new FormData(form).forEach(function (v, k) { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; }

  var handlers = {
    pago: function (d) {
      var monto = Number(d.monto), tasa = Number(d.tasa) || tasaDe(d.fecha.slice(0, 7));
      if (!(monto > 0)) return toast('Indica un monto válido.', true);
      var u = byId(S.unidades, d.unidadId); if (!u) return toast('Elige una unidad.', true);
      S.pagos.push({ id: nid('p'), unidadId: u.id, fecha: d.fecha, moneda: d.moneda, monto: r2(monto), tasa: tasa, montoUSD: toUSD(monto, d.moneda, tasa), referencia: d.referencia, nota: d.nota });
      save(); toast('Pago registrado para ' + u.codigo + ': ' + usd(toUSD(monto, d.moneda, tasa)));
    },
    unidad: function (d, form) {
      var u = byId(S.unidades, form.getAttribute('data-id'));
      u.propietario = d.propietario; u.inquilino = d.inquilino; u.telefono = d.telefono; u.email = d.email;
      save(); toast('Datos de ' + u.codigo + ' guardados.');
    },
    cuotas: function (d) {
      var mes = d.mes, total = planilla(mes).total, cuota = r2(total / S.unidades.length);
      if (S.cargos.some(function (c) { return c.tipo === 'ordinaria' && c.mes === mes; })) return toast('Ese mes ya tiene cuotas.', true);
      S.unidades.forEach(function (u) { S.cargos.push({ id: nid('c'), unidadId: u.id, mes: mes, fecha: mes + '-28', concepto: 'Cuota ordinaria ' + mes, tipo: 'ordinaria', monto: cuota }); });
      save(); toast('Cuotas de ' + mesLabel(mes) + ' generadas: ' + usd(cuota) + ' por unidad.');
    },
    especial: function (d) {
      var total = Number(d.total); if (!(total > 0)) return toast('Indica el monto total.', true);
      var us = S.unidades.filter(function (u) { return !d.sector || u.sector === d.sector; });
      var cuota = r2(total / us.length), f = hoy();
      us.forEach(function (u) { S.cargos.push({ id: nid('c'), unidadId: u.id, mes: f.slice(0, 7), fecha: f, concepto: 'Cuota especial: ' + d.concepto, tipo: 'especial', monto: cuota }); });
      save(); toast('Cuota especial cargada a ' + us.length + ' unidades: ' + usd(cuota) + ' c/u.');
    },
    extra: function (d) {
      var monto = Number(d.monto), tasa = Number(d.tasa) || tasaDe(d.fecha.slice(0, 7));
      if (!(monto > 0)) return toast('Indica un monto válido.', true);
      S.extraordinarios.push({ id: nid('x'), fecha: d.fecha, concepto: d.concepto, moneda: d.moneda, monto: r2(monto), montoUSD: toUSD(monto, d.moneda, tasa), destino: d.destino, nota: '' });
      save(); toast('Ingreso extraordinario registrado.');
    },
    gasto: function (d) {
      var monto = Number(d.monto), tasa = Number(d.tasa) || tasaDe(d.fecha.slice(0, 7));
      if (!(monto > 0)) return toast('Indica un monto válido.', true);
      var g = { id: nid('g'), mes: d.fecha.slice(0, 7), fecha: d.fecha, categoria: d.categoria, sector: d.sector, descripcion: d.descripcion, proveedor: d.proveedor, moneda: d.moneda, monto: r2(monto), tasa: tasa, montoUSD: toUSD(monto, d.moneda, tasa), origen: 'manual' };
      S.gastos.push(g); ui.mesGastos = g.mes;
      if (!S.config.tasas[g.mes]) S.config.tasas[g.mes] = tasa;
      save(); toast('Gasto registrado en ' + mesLabel(g.mes) + '.');
    },
    config: function (d) {
      var a = Number(d.admin) / 100, r = Number(d.reserva) / 100;
      if (!(a >= 0 && r >= 0)) return toast('Porcentajes inválidos.', true);
      S.config.admin = a; S.config.reserva = r;
      Object.keys(d).forEach(function (k) { if (k.indexOf('tasa_') === 0 && Number(d[k]) > 0) S.config.tasas[k.slice(5)] = Number(d[k]); });
      save(); toast('Configuración guardada. Las cuotas ya generadas no cambian.');
    }
  };

  function csvCell(v) { var s = String(v == null ? '' : v); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function download(name, rows) {
    var csv = '﻿' + rows.map(function (r) { return r.map(csvCell).join(';'); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  var dec = function (n) { return String(r2(n)).replace('.', ','); };
  var exporters = {
    unidades: function () { download('unidades_saldos.csv', [['Sector', 'Unidad', 'Propietario', 'Inquilino', 'Teléfono', 'Correo', 'Saldo USD', 'Estado']].concat(S.unidades.map(function (u) { return [u.sector, u.codigo, u.propietario, u.inquilino, u.telefono, u.email, dec(saldo(u.id)), estado(u.id).t]; }))); },
    pagos: function () { download('pagos.csv', [['Fecha', 'Unidad', 'Moneda', 'Monto', 'Tasa', 'Equivalente USD', 'Referencia', 'Nota']].concat(S.pagos.map(function (p) { var u = byId(S.unidades, p.unidadId); return [p.fecha, u ? u.codigo : '', p.moneda, dec(p.monto), dec(p.tasa), dec(p.montoUSD), p.referencia, p.nota]; }))); },
    cargos: function () { download('cuotas.csv', [['Fecha', 'Mes', 'Unidad', 'Concepto', 'Tipo', 'Monto USD']].concat(S.cargos.map(function (c) { var u = byId(S.unidades, c.unidadId); return [c.fecha, c.mes, u ? u.codigo : '', c.concepto, c.tipo, dec(c.monto)]; }))); },
    plantilla: function () { download('plantilla_unidades.csv', [['sector', 'codigo', 'propietario', 'inquilino', 'telefono', 'email']].concat(S.unidades.map(function (u) { return [u.sector, u.codigo, '', '', '', '']; }))); },
    gastos: function () { download('gastos.csv', [['Fecha', 'Mes', 'Descripción', 'Proveedor', 'Categoría', 'Sector', 'Moneda', 'Monto', 'Tasa', 'Equivalente USD']].concat(S.gastos.map(function (g) { return [g.fecha, g.mes, g.descripcion, g.proveedor, g.categoria, g.sector, g.moneda, dec(g.monto), dec(g.tasa), dec(g.montoUSD)]; }))); }
  };

  function parseCsv(text) {
    var sep = text.indexOf(';') >= 0 ? ';' : ',';
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim(); }); });
  }

  function importar(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var rows = parseCsv(String(fr.result).replace(/^﻿/, ''));
      var head = rows.shift().map(function (h) { return h.trim().toLowerCase(); });
      var ix = function (n) { return head.indexOf(n); };
      if (ix('codigo') < 0 || ix('sector') < 0) return toast('El archivo debe tener al menos las columnas sector y codigo.', true);
      var nuevas = rows.map(function (r) {
        var g = function (n) { return ix(n) >= 0 ? (r[ix(n)] || '').trim() : ''; };
        // El propietario puede venir vacío: la unidad queda "Por asignar" y se completa después.
        return { id: nid('u'), sector: g('sector'), codigo: g('codigo'), propietario: g('propietario') || 'Por asignar', inquilino: g('inquilino'), telefono: g('telefono'), email: g('email') };
      }).filter(function (u) { return u.codigo; });
      if (!nuevas.length) return toast('No se encontraron unidades en el archivo.', true);
      if (!confirm('Se cargarán ' + nuevas.length + ' unidades y se borrarán las unidades, cuotas y pagos de ejemplo. ¿Continuar?')) return;
      S.unidades = nuevas; S.cargos = []; S.pagos = [];
      save(); toast(nuevas.length + ' unidades importadas. Genera las cuotas desde Cobranza.'); render();
    };
    fr.readAsText(file, 'utf-8');
  }

  // ---------- eventos ----------
  document.addEventListener('submit', function (ev) {
    var f = ev.target, k = f.getAttribute('data-form');
    if (!k || !handlers[k]) return;
    ev.preventDefault();
    if (!soloAdmin()) return toast('Solo la administración puede registrar.', true);
    handlers[k](formData(f), f);
    render();
  });
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var go = t.closest('[data-go]'); if (go) { location.hash = go.getAttribute('data-go'); return; }
    var ps = t.closest('[data-paso]'); if (ps) { ejecutarPaso(Number(ps.getAttribute('data-paso'))); return; }
    if (t.closest('[data-caso-fin]')) { caso().activo = false; setRol('admin'); save(); location.hash = '#caso'; render(); return; }
    if (t.closest('[data-caso-reset]')) {
      if (!confirm('¿Reiniciar el caso? Se vuelve a los datos iniciales y se pierde lo registrado.')) return;
      S = window.TerrazasSeed.buildSeed(); setRol('admin');
      ui.filtroSector = ''; ui.filtroEstado = ''; ui.busca = ''; ui.mesGastos = null;
      save(); toast('Caso reiniciado.'); render(); return;
    }
    var ex = t.closest('[data-export]'); if (ex) { exporters[ex.getAttribute('data-export')](); return; }
    var dg = t.closest('[data-del-gasto]');
    if (dg && soloAdmin()) {
      var g = byId(S.gastos, dg.getAttribute('data-del-gasto'));
      if (g && confirm('¿Eliminar el gasto "' + g.descripcion + '"?')) { S.gastos = S.gastos.filter(function (x) { return x !== g; }); save(); render(); }
      return;
    }
    if (t.closest('[data-reset]') && confirm('¿Restablecer los datos de demostración? Se perderá lo registrado.')) {
      S = window.TerrazasSeed.buildSeed(); save(); toast('Datos de demostración restablecidos.'); render();
    }
  });
  document.addEventListener('input', function (ev) {
    if (ev.target.id === 'busca') {
      ui.busca = ev.target.value;
      var pos = ev.target.selectionStart; render();
      var b = document.getElementById('busca'); b.focus(); b.setSelectionRange(pos, pos);
    }
  });
  document.addEventListener('change', function (ev) {
    var id = ev.target.id;
    if (id === 'fSector') { ui.filtroSector = ev.target.value; render(); }
    else if (id === 'fEstado') { ui.filtroEstado = ev.target.value; render(); }
    else if (id === 'mesGastos') { ui.mesGastos = ev.target.value; render(); }
    else if (id === 'propSel') { ui.propUnidad = ev.target.value; render(); }
    else if (id === 'importCsv' && ev.target.files[0]) importar(ev.target.files[0]);
    else if (id === 'rol') {
      ui.rol = ev.target.value;
      try { localStorage.setItem(ROLE_KEY, ui.rol); } catch (e) { /* sin almacenamiento */ }
      if (ui.rol !== 'prop' && location.hash === '#propietario') location.hash = '#panel';
      render();
    }
  });
  window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });

  load();
  render();
})();
