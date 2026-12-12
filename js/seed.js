/* Datos iniciales del prototipo.
 * - Gastos: montos tomados del Informe Preliminar de Gestión Ene–Oct 2026
 *   (planillas mensuales en USD). Las partidas con monto explícito en el informe
 *   van una por una; el resto del subtotal de cada mes queda en una sola línea
 *   "Servicios, vigilancia y operación (sin desglose)" para que el subtotal
 *   cuadre exactamente con la planilla.
 * - Unidades, propietarios y pagos: DATOS DE EJEMPLO. Se reemplazan con el
 *   listado maestro del condominio (Configuración > Importar unidades).
 */
(function () {
  'use strict';

  var MESES = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10'];

  // Subtotal de partidas por mes (planillas del informe, USD).
  var SUBTOTAL = {
    '2026-01': 2694.23, '2026-02': 3264.78, '2026-03': 3044.13, '2026-04': 3542.26, '2026-05': 3323.86,
    '2026-06': 4496.22, '2026-07': 3743.83, '2026-08': 4302.84, '2026-09': 3475.92, '2026-10': 4115.73
  };

  // Tasa implícita Bs./$ por mes (informe). Oct–Dic sin cierre: se usa la de septiembre como referencia.
  var TASAS = {
    '2026-01': 258.13, '2026-02': 252.02, '2026-03': 369.71, '2026-04': 399.62, '2026-05': 350.67,
    '2026-06': 374.36, '2026-07': 591.12, '2026-08': 573.88, '2026-09': 600.73, '2026-10': 600.73,
    '2026-11': 600.73, '2026-12': 600.73
  };

  // [mes, categoría, sector, descripción, monto USD]
  var PARTIDAS = [
    ['2026-01', 'Mantenimiento', 'Áreas comunes', 'Pintura pared perimetral', 50.00],
    ['2026-02', 'Mantenimiento', 'Edificio Uno', 'Pintura pasillos Edif. 1 (materiales)', 373.90],
    ['2026-02', 'Mantenimiento', 'Edificio Uno', 'Pintura pasillos Edif. 1 (mano de obra)', 200.00],
    ['2026-02', 'Electricidad', 'Áreas comunes', 'Bombillos', 72.50],
    ['2026-03', 'Ascensores', 'Edificio Uno', 'Mantenimiento ascensor Edif. 1', 40.00],
    ['2026-03', 'Ascensores', 'Edificio Dos', 'Mantenimiento ascensor Edif. 2', 40.00],
    ['2026-03', 'Mantenimiento', 'Edificio Dos', 'Pintura ascensor Edif. 2 (materiales)', 180.00],
    ['2026-03', 'Mantenimiento', 'Edificio Dos', 'Pintura ascensor Edif. 2 (mano de obra)', 200.00],
    ['2026-03', 'Portones y accesos', 'Áreas comunes', 'Motor portón', 30.00],
    ['2026-04', 'Portones y accesos', 'Áreas comunes', 'Receptor portón', 346.00],
    ['2026-04', 'Portones y accesos', 'Áreas comunes', 'Soldadura y sustitución de hembrilla en acceso', 65.79],
    ['2026-04', 'Mantenimiento', 'Edificio Dos', 'Pintura pasillos Edif. 2', 200.00],
    ['2026-04', 'Electricidad', 'Casas', 'Lámparas solares casas (cuota 1/2)', 84.15],
    ['2026-05', 'Seguridad', 'Edificio Uno', 'Cerraduras gabinetes hall Edif. 1 y 2', 65.00],
    ['2026-05', 'Portones y accesos', 'Áreas comunes', 'Soldadura en 3 portones / adm.', 180.00],
    ['2026-05', 'Mantenimiento', 'Edificio Uno', 'Pintura pasillos Edif. 1', 146.12],
    ['2026-05', 'Electricidad', 'Casas', 'Lámparas solares casas (cuota 2/2)', 84.15],
    ['2026-05', 'Bombas e hidráulica', 'Casas', 'Relé bombas casas', 150.00],
    ['2026-05', 'Seguridad', 'Áreas comunes', 'Cámaras', 59.50],
    ['2026-06', 'Vigilancia', 'Áreas comunes', 'Vigilancia 1ra quincena', 988.00],
    ['2026-06', 'Vigilancia', 'Áreas comunes', 'Vigilancia 2da quincena', 988.00],
    ['2026-06', 'Limpieza', 'Áreas comunes', 'Limpieza', 126.10],
    ['2026-06', 'Jardinería', 'Edificio Dos', 'Jardines internos Edif. 2', 330.00],
    ['2026-06', 'Portones y accesos', 'Áreas comunes', 'GSM y motor', 195.00],
    ['2026-06', 'Mejoras', 'Áreas comunes', 'Coworking: acondicionamiento parte 1', 500.00],
    ['2026-07', 'Vigilancia', 'Áreas comunes', 'Vigilancia 1ra quincena', 988.00],
    ['2026-07', 'Vigilancia', 'Áreas comunes', 'Vigilancia 2da quincena', 988.00],
    ['2026-07', 'Jardinería', 'Áreas comunes', 'Sustrato jardines', 30.00],
    ['2026-07', 'Seguridad', 'Áreas comunes', 'Extintores y mangueras (1ra etapa)', 85.00],
    ['2026-07', 'Jardinería', 'Edificio Uno', 'Jardines internos Edif. 1', 70.00],
    ['2026-07', 'Mejoras', 'Áreas comunes', 'Coworking: acondicionamiento parte 2', 500.00],
    ['2026-08', 'Vigilancia', 'Áreas comunes', 'Vigilancia 1ra quincena', 988.00],
    ['2026-08', 'Vigilancia', 'Áreas comunes', 'Vigilancia 2da quincena', 988.00],
    ['2026-08', 'Portones y accesos', 'Áreas comunes', 'Motor portón / GSM', 80.00],
    ['2026-08', 'Electricidad', 'Áreas comunes', 'Mantenimiento casetas de transformación', 200.00],
    ['2026-08', 'Electricidad', 'Edificio Uno', 'Tableros eléctricos Edif. 1 y 2', 40.00],
    ['2026-08', 'Electricidad', 'Áreas comunes', 'Bombillos', 78.79],
    ['2026-08', 'Mantenimiento', 'Áreas comunes', 'Pintura edificio administrativo', 84.97],
    ['2026-08', 'Limpieza', 'Áreas comunes', 'Fumigación general', 195.00],
    ['2026-08', 'Jardinería', 'Edificio Dos', 'Jardines Edif. 2', 45.00],
    ['2026-09', 'Vigilancia', 'Áreas comunes', 'Vigilancia 1ra quincena', 988.00],
    ['2026-09', 'Vigilancia', 'Áreas comunes', 'Vigilancia 2da quincena', 988.00],
    ['2026-09', 'Servicios', 'Edificio Uno', 'Gas Edif. 1', 172.49],
    ['2026-09', 'Servicios', 'Edificio Dos', 'Gas Edif. 2', 89.99],
    ['2026-09', 'Jardinería', 'Áreas comunes', 'Jardinería', 350.00],
    ['2026-09', 'Portones y accesos', 'Áreas comunes', 'Motor portón', 30.00],
    ['2026-09', 'Servicios', 'Áreas comunes', 'CANTV / internet / chip', 51.05],
    ['2026-09', 'Limpieza', 'Áreas comunes', 'Limpieza', 93.40],
    ['2026-09', 'Administrativos', 'Áreas comunes', 'Diferencial cambiario', 30.12],
    ['2026-09', 'Mantenimiento', 'Áreas comunes', 'Cerámica baño trabajadores', 24.00],
    ['2026-09', 'Electricidad', 'Áreas comunes', 'Lámpara de emergencia garita', 42.00],
    ['2026-09', 'Electricidad', 'Edificio Uno', 'Lámpara de emergencia Edif. 1', 31.50],
    ['2026-10', 'Vigilancia', 'Áreas comunes', 'Vigilancia 1ra quincena', 988.00],
    ['2026-10', 'Vigilancia', 'Áreas comunes', 'Vigilancia 2da quincena', 988.00],
    ['2026-10', 'Servicios', 'Edificio Uno', 'Gas Edif. 1', 205.00],
    ['2026-10', 'Servicios', 'Edificio Dos', 'Gas Edif. 2', 130.00],
    ['2026-10', 'Jardinería', 'Áreas comunes', 'Jardinería', 350.00],
    ['2026-10', 'Servicios', 'Áreas comunes', 'CANTV / internet / chip', 52.27],
    ['2026-10', 'Mejoras', 'Áreas comunes', 'Equipamiento Coworking (cuota 1/4 de $2.528,35)', 632.09],
    ['2026-10', 'Vigilancia', 'Áreas comunes', 'Feriados vigilancia / mantenimiento', 110.00],
    ['2026-10', 'Administrativos', 'Áreas comunes', 'Respaldo PC oficina administración', 30.00]
  ];

  // Generador pseudoaleatorio con semilla fija: la demo siempre arranca igual.
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var NOMBRES = ['María', 'José', 'Carmen', 'Luis', 'Ana', 'Carlos', 'Rosa', 'Jesús', 'Yolanda', 'Pedro', 'Gabriela', 'Rafael', 'Luisa', 'Miguel', 'Daniela', 'Andrés', 'Patricia', 'Jorge', 'Elena', 'Ricardo', 'Mariela', 'Fernando', 'Isabel', 'Alejandro'];
  var APELLIDOS = ['Rodríguez', 'González', 'Pérez', 'Hernández', 'Martínez', 'García', 'López', 'Ramírez', 'Torres', 'Rivas', 'Mendoza', 'Rojas', 'Díaz', 'Morales', 'Castillo', 'Salazar', 'Contreras', 'Briceño', 'Paredes', 'Quintero', 'Uzcátegui', 'Molina'];

  function r2(n) { return Math.round(n * 100) / 100; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function buildSeed() {
    var rand = rng(2026);
    var pick = function (arr) { return arr[Math.floor(rand() * arr.length)]; };
    var idn = 0;
    var nid = function (p) { idn += 1; return p + idn; };

    var config = { admin: 0.10, reserva: 0.30, tasas: TASAS, mesActual: '2026-10', alicuota: 'igual' };

    // Gastos del informe + línea de cuadre por mes.
    var gastos = [];
    MESES.forEach(function (mes) {
      var suma = 0;
      PARTIDAS.filter(function (p) { return p[0] === mes; }).forEach(function (p, i) {
        suma += p[4];
        gastos.push({ id: nid('g'), mes: mes, fecha: mes + '-' + pad(Math.min(28, 5 + i * 2)), categoria: p[1], sector: p[2], descripcion: p[3], proveedor: '', moneda: 'USD', monto: p[4], tasa: TASAS[mes], montoUSD: p[4], origen: 'informe' });
      });
      var resto = r2(SUBTOTAL[mes] - suma);
      gastos.push({ id: nid('g'), mes: mes, fecha: mes + '-28', categoria: 'Servicios y operación', sector: 'Áreas comunes', descripcion: 'Servicios, vigilancia y operación (sin desglose en el informe)', proveedor: '', moneda: 'USD', monto: resto, tasa: TASAS[mes], montoUSD: resto, origen: 'informe' });
    });

    // Unidades de ejemplo: 56 + 56 apartamentos y 38 casas = 150.
    var unidades = [];
    function persona() { return pick(NOMBRES) + ' ' + pick(APELLIDOS); }
    [['Edificio Uno', 'E1'], ['Edificio Dos', 'E2']].forEach(function (ed) {
      for (var piso = 1; piso <= 14; piso++) {
        ['A', 'B', 'C', 'D'].forEach(function (l) {
          unidades.push({ id: nid('u'), sector: ed[0], codigo: ed[1] + '-' + pad(piso) + l, propietario: persona(), inquilino: rand() < 0.18 ? persona() : '', telefono: '', email: '' });
        });
      }
    });
    for (var c = 1; c <= 38; c++) {
      unidades.push({ id: nid('u'), sector: 'Casas', codigo: 'C-' + pad(c), propietario: persona(), inquilino: rand() < 0.1 ? persona() : '', telefono: '', email: '' });
    }

    // Cuota ordinaria de cada mes = total de la planilla / número de unidades.
    var cargos = [];
    MESES.forEach(function (mes) {
      var total = SUBTOTAL[mes] * (1 + config.admin + config.reserva);
      var cuota = r2(total / unidades.length);
      unidades.forEach(function (u) {
        cargos.push({ id: nid('c'), unidadId: u.id, mes: mes, fecha: mes + '-28', concepto: 'Cuota ordinaria ' + mes, tipo: 'ordinaria', monto: cuota });
      });
    });

    // Pagos de ejemplo según un perfil de pagador por unidad.
    var pagos = [];
    var HOY = '2026-12-10';
    unidades.forEach(function (u) {
      var x = rand();
      var perfil = x < 0.65 ? 'puntual' : x < 0.85 ? 'atrasado' : x < 0.95 ? 'moroso' : 'parcial';
      var corte = perfil === 'moroso' ? 3 + Math.floor(rand() * 5) : perfil === 'atrasado' ? MESES.length - 1 - Math.floor(rand() * 2) : MESES.length;
      MESES.forEach(function (mes, i) {
        var cargo = cargos.find(function (k) { return k.unidadId === u.id && k.mes === mes; });
        var monto = cargo.monto;
        if (i >= corte) {
          if (perfil === 'moroso' && rand() < 0.15) monto = r2(monto * 0.4); else return;
        }
        if (perfil === 'parcial') monto = r2(monto * (0.5 + rand() * 0.3));
        var y = Number(mes.slice(0, 4)), m = Number(mes.slice(5)) + 1;
        if (m > 12) { m = 1; y += 1; }
        var fecha = y + '-' + pad(m) + '-' + pad(1 + Math.floor(rand() * 20));
        if (fecha > HOY) fecha = HOY;
        var mp = fecha.slice(0, 7);
        var z = rand();
        var moneda = z < 0.5 ? 'USD' : z < 0.85 ? 'Bs' : 'USDT';
        var tasa = TASAS[mp] || TASAS['2026-09'];
        pagos.push({
          id: nid('p'), unidadId: u.id, fecha: fecha, moneda: moneda,
          monto: moneda === 'Bs' ? r2(monto * tasa) : monto, tasa: tasa, montoUSD: monto,
          referencia: (moneda === 'USD' ? 'ZELLE-' : moneda === 'Bs' ? 'PM-' : 'USDT-') + Math.floor(100000 + rand() * 899999),
          nota: 'Pago cuota ' + mes
        });
      });
    });

    var extraordinarios = [
      { id: nid('x'), fecha: '2026-11-05', concepto: 'Recuperación de deuda de condominio de un propietario (vía demanda / gestión de cobro)', moneda: 'USDT', monto: 4000, montoUSD: 4000, destino: 'Sistema de inversor solar (respaldo eléctrico); pendientes lámparas de emergencia y protectores trifásicos', nota: 'Monto aproximado según el informe; por confirmar con la administración. Resguardado en USDT.' }
    ];

    return { version: 1, config: config, unidades: unidades, cargos: cargos, pagos: pagos, gastos: gastos, extraordinarios: extraordinarios };
  }

  window.TerrazasSeed = { buildSeed: buildSeed, MESES: MESES, SUBTOTAL: SUBTOTAL };
})();
