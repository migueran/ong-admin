const { test } = require('node:test');
const assert = require('node:assert/strict');
const movimientoServiceFactory = require('../../../../../dist/src/api/movimiento/services/movimiento.js').default;

const { setGlobalStrapi, MOVIMIENTO_UID, ORIGEN_UIDS } = require('./harness.js');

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
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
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

test('reporte ordena por fecha y createdAt ascendentes cuando se pide el más antiguo', async (t) => {
  let pageQuery;
  const strapi = {
    db: {
      query: () => ({
        findPage: async (params) => {
          pageQuery = params;
          return { results: [], pagination: { page: 1, pageSize: 20, total: 0 } };
        },
        findMany: async () => [],
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  await movimientoServiceFactory({ strapi }).reporte({ orden: 'asc' }, 1);

  assert.deepEqual(pageQuery.orderBy, [{ date: 'asc' }, { createdAt: 'asc' }]);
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
