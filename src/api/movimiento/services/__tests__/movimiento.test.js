const { test } = require('node:test');
const assert = require('node:assert/strict');
const ExcelJS = require('exceljs');
const movimientoServiceFactory = require('../../../../../dist/src/api/movimiento/services/movimiento.js').default;

const MOVIMIENTO_UID = 'api::movimiento.movimiento';
const CUENTA_UID = 'api::cuenta.cuenta';
const ORIGEN_UIDS = [
  'api::recibo.recibo',
  'api::aporte.aporte',
  'api::espontaneo.espontaneo',
  'api::correccion.correccion',
  'api::pago.pago',
];

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  strapi.contentType ??= () => ({});
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

function mockCoreCreate(t, service, implementation) {
  const coreService = Object.getPrototypeOf(service);
  const originalCreate = coreService.create;
  coreService.create = implementation;
  t.after(() => {
    coreService.create = originalCreate;
  });
}

test('reporte aplica filtros, orden y paginación, y enriquece movimientos', async (t) => {
  const pagination = { page: 2, pageSize: 20, total: 2 };
  const movements = [
    { id: 1, type: 'HABER', amount: '25.50', saldo: '75.50', date: '2026-11-27', cuenta: { name: 'Banco' } },
    { id: 2, type: 'DEBE', amount: 10, saldo: 65.5, date: '2026-11-26' },
  ];
  const aporteDetalle = {
    id: 30,
    movimiento: { id: 1 },
    description: 'Aporte mensual',
  };
  let pageQuery;
  const originQueries = [];
  const strapi = {
    db: {
      query: (uid) => ({
        findPage: async (params) => {
          assert.equal(uid, MOVIMIENTO_UID);
          pageQuery = params;
          return { results: movements, pagination };
        },
        findMany: async (params) => {
          originQueries.push({ uid, params });
          return uid === 'api::aporte.aporte' ? [aporteDetalle] : [];
        },
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = movimientoServiceFactory({ strapi });
  const result = await service.reporte(
    { cuenta: 'cuenta-doc', desde: '2026-11-01', hasta: '2026-11-30' },
    2
  );

  assert.deepEqual(pageQuery, {
    page: 2,
    pageSize: 20,
    where: {
      cuenta: { documentId: 'cuenta-doc' },
      date: {
        $gte: new Date('2026-11-01T00:00:00'),
        $lte: new Date('2026-11-30T23:59:59.999'),
      },
    },
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
    populate: {
      cuenta: true,
      user: { select: ['id', 'firstname', 'lastname', 'email'] },
    },
  });
  assert.deepEqual(originQueries.map(({ uid }) => uid), ORIGEN_UIDS);
  assert.equal(result.pagination, pagination);
  assert.deepEqual(result.results, [
    {
      ...movements[0],
      origen: 'Aporte',
      detalle: aporteDetalle,
      debe: null,
      haber: '25.50',
    },
    {
      ...movements[1],
      origen: 'Sin origen',
      detalle: null,
      debe: 10,
      haber: null,
    },
  ]);
});

test('reporte devuelve resultados vacíos sin consultar detalles de origen', async (t) => {
  const pagination = { page: 1, pageSize: 20, total: 0 };
  let originQueries = 0;
  const strapi = {
    db: {
      query: (uid) => ({
        findPage: async () => ({ results: [], pagination }),
        findMany: async () => {
          originQueries += 1;
          return [];
        },
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = movimientoServiceFactory({ strapi });
  const result = await service.reporte({}, 1);

  assert.deepEqual(result, { results: [], pagination });
  assert.equal(originQueries, 0);
});

test('reporte propaga errores de la consulta paginada', async (t) => {
  const error = new Error('Movement query failed');
  const strapi = {
    db: {
      query: () => ({
        findPage: async () => {
          throw error;
        },
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = movimientoServiceFactory({ strapi });

  await assert.rejects(() => service.reporte({}, 1), (err) => err === error);
});

// reporte
// test('Filtros ausentes, solo cuenta, solo `desde`, solo `hasta` y rango completo', () => {});
// test('Límites de fecha: desde `00:00:00` y hasta `23:59:59.999`', () => {});
// test('Valores explícitos de `page` y `pageSize`; orden por `date` e `id` descendentes', () => {});
// test('`populate` de cuenta y usuario', () => {});
// test('Origen asociado para cada tipo: recibo, aporte, espontáneo, corrección y pago; verifica sus `populate` específicos', () => {});
// test('Varios movimientos con mezcla de orígenes, más uno sin origen', () => {});
// test('`DEBE`/`HABER` con importe numérico/string y preservación de propiedades originales', () => {});
// test('Resultados vacíos, errores de `findPage` y errores al consultar detalles', () => {});

test('exportar genera un XLSX con encabezados y datos de movimientos', async (t) => {
  const movement = {
    id: 1,
    type: 'HABER',
    amount: '42.50',
    saldo: '142.75',
    date: '2026-11-27T12:00:00.000Z',
    cuenta: { name: 'Cuenta corriente' },
    user: { firstname: 'Ana', lastname: 'Pérez' },
  };
  const aporteDetalle = {
    id: 10,
    movimiento: { id: 1 },
    description: 'Aporte noviembre',
  };
  let findManyQuery;
  const strapi = {
    db: {
      query: (uid) => ({
        findMany: async (params) => {
          if (uid === MOVIMIENTO_UID) {
            findManyQuery = params;
            return [movement];
          }
          return uid === 'api::aporte.aporte' ? [aporteDetalle] : [];
        },
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = movimientoServiceFactory({ strapi });
  const buffer = await service.exportar({ cuenta: 'cuenta-doc' });

  assert.ok(Buffer.isBuffer(buffer));
  assert.ok(buffer.length > 0);
  assert.deepEqual(findManyQuery, {
    where: { cuenta: { documentId: 'cuenta-doc' } },
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
    populate: {
      cuenta: true,
      user: { select: ['id', 'firstname', 'lastname', 'email'] },
    },
  });

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const worksheet = workbook.getWorksheet('Movimientos');
  assert.ok(worksheet);
  assert.deepEqual(worksheet.getRow(1).values.slice(1), [
    'Tipo', 'Fecha', 'Cuenta', 'Usuario', 'Debe', 'Haber', 'Saldo', 'Detalle',
  ]);
  assert.equal(worksheet.getRow(1).font.bold, true);
  assert.equal(worksheet.getColumn(2).numFmt, 'dd/mm/yyyy');

  const row = worksheet.getRow(2);
  assert.equal(row.getCell(1).value, 'Aporte');
  assert.equal(row.getCell(2).value.getTime(), new Date(movement.date).getTime());
  assert.equal(row.getCell(3).value, 'Cuenta corriente');
  assert.equal(row.getCell(4).value, 'Ana Pérez');
  assert.equal(row.getCell(5).value, null);
  assert.equal(row.getCell(6).value, 42.5);
  assert.equal(row.getCell(7).value, 142.75);
  assert.equal(row.getCell(8).value, 'Aporte noviembre');
});

// exportar
// test('Repite casos de filtros y orden, usando `findMany` sin paginación', () => {});
// test('Comprueba columnas, encabezados, anchos, negrita y formato de fecha', () => {});
// test('Comprueba cada tipo de origen, los valores de debe/haber/saldo y su conversión numérica', () => {});
// test('Cuenta o usuario ausentes; nombre completo, fallback a email y usuario vacío', () => {});
// test('Detalle con `description`, fallback a `nroComprobante` y detalle vacío', () => {});
// test('Exportación sin movimientos y propagación de errores de consulta o escritura del archivo', () => {});

test('create crea un movimiento HABER en transacción y suma al saldo previo', async (t) => {
  const cuenta = { id: 4, documentId: 'cuenta-doc' };
  const calls = { queries: [], transactions: 0, create: null };
  const strapi = {
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          if (uid === CUENTA_UID) return cuenta;
          if (uid === MOVIMIENTO_UID) return { id: 7, saldo: '10.10' };
          throw new Error(`Unexpected query: ${uid}`);
        },
      }),
      transaction: async (callback) => {
        calls.transactions += 1;
        return callback();
      },
    },
  };
  setGlobalStrapi(t, strapi);

  const service = movimientoServiceFactory({ strapi });
  mockCoreCreate(t, service, async (params) => {
    calls.create = params;
    return { documentId: 'movimiento-doc' };
  });

  const params = {
    status: 'published',
    data: {
      date: '2026-11-27',
      type: 'HABER',
      amount: '2.25',
      currency: 'ARS',
      cuenta: 'cuenta-doc',
    },
  };
  const result = await service.create(params);

  assert.deepEqual(result, { documentId: 'movimiento-doc' });
  assert.equal(calls.transactions, 1);
  assert.deepEqual(calls.queries, [
    { uid: CUENTA_UID, params: { where: { documentId: 'cuenta-doc' } } },
    { uid: MOVIMIENTO_UID, params: { where: { cuenta: { id: cuenta.id } }, orderBy: { id: 'desc' } } },
  ]);
  assert.deepEqual(calls.create, {
    ...params,
    data: { ...params.data, saldo: 12.35 },
  });
});

test('create crea un movimiento DEBE restando del saldo inicial cero', async (t) => {
  const cuenta = { id: 5, documentId: 'cuenta-5' };
  let created;
  const strapi = {
    db: {
      query: (uid) => ({
        findOne: async () => uid === CUENTA_UID ? cuenta : null,
      }),
      transaction: async (callback) => callback(),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = movimientoServiceFactory({ strapi });
  mockCoreCreate(t, service, async (params) => {
    created = params;
    return { id: 12 };
  });

  const result = await service.create({
    data: {
      date: '2026-11-27',
      type: 'DEBE',
      amount: 15.5,
      cuenta: cuenta.id,
    },
  });

  assert.deepEqual(result, { id: 12 });
  assert.equal(created.data.saldo, -15.5);
});

test('create rechaza datos inválidos y cuentas inexistentes sin crear el movimiento', async (t) => {
  const validData = { date: '2026-11-27', type: 'HABER', amount: 10, cuenta: 'cuenta-doc' };
  const cases = [
    { name: 'importe cero', data: { ...validData, amount: 0 }, error: /amount debe ser mayor a cero/ },
    { name: 'importe negativo', data: { ...validData, amount: -1 }, error: /amount debe ser mayor a cero/ },
    { name: 'importe no numérico', data: { ...validData, amount: 'no-numérico' }, error: /amount debe ser mayor a cero/ },
    { name: 'tipo inválido', data: { ...validData, type: 'TRANSFERENCIA' }, error: /type debe ser DEBE o HABER/ },
    { name: 'cuenta faltante', data: { ...validData, cuenta: undefined }, error: /cuenta es obligatoria/ },
    { name: 'cuenta inexistente', data: validData, accountMissing: true, error: /cuenta no existe/ },
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async (t) => {
      let transactions = 0;
      let coreCreateCalls = 0;
      const strapi = {
        db: {
          query: (uid) => ({
            findOne: async () => {
              if (uid === CUENTA_UID) return scenario.accountMissing ? null : { id: 4 };
              throw new Error(`Unexpected query: ${uid}`);
            },
          }),
          transaction: async (callback) => {
            transactions += 1;
            return callback();
          },
        },
      };
      setGlobalStrapi(t, strapi);

      const service = movimientoServiceFactory({ strapi });
      mockCoreCreate(t, service, async () => {
        coreCreateCalls += 1;
      });

      await assert.rejects(() => service.create({ data: scenario.data }), scenario.error);
      assert.equal(coreCreateCalls, 0);
      assert.equal(transactions, scenario.accountMissing ? 1 : 0);
    });
  }
});

// create
// test('`HABER` suma y `DEBE` resta; saldo inicial cero y redondeo a dos decimales', () => {});
// test('Montos válidos como número y string; valores cero, negativos, no numéricos y vacíos', () => {});
// test('Tipos distintos de `DEBE`/`HABER`; cuenta requerida, referencias por `documentId` o por `id`, y cuenta inexistente', () => {});
// test('Verifica lookup del último movimiento, transacción, parámetros originales y saldo enviado a `super.create`', () => {});
// test('Propagación de errores al consultar cuenta, último movimiento o al crear', () => {});
// test('Llamadas concurrentes para verificar que `enCola` evita cálculos de saldo sobre un mismo valor previo', () => {});
