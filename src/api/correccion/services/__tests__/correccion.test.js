const { test } = require('node:test');
const assert = require('node:assert/strict');
const correccionServiceFactory = require('../../../../../dist/src/api/correccion/services/correccion.js').default;

const CORRECCION_UID = 'api::correccion.correccion';
const MOVIMIENTO_UID = 'api::movimiento.movimiento';
const CUENTA_UID = 'api::cuenta.cuenta';
const DETALLE_UIDS = [
  'api::aporte.aporte',
  'api::espontaneo.espontaneo',
  'api::recibo.recibo',
  'api::pago.pago',
  CORRECCION_UID,
];

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

function makeCreateStrapi({ movements, associated } = {}) {
  const calls = { queries: [], creates: [] };
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          if (uid === MOVIMIENTO_UID) {
            return movements?.[params.where.documentId] ?? null;
          }
          return uid === associated ? { id: 55 } : null;
        },
      }),
    },
    documents: (uid) => {
      assert.equal(uid, CORRECCION_UID);
      return {
        create: async (params) => {
          calls.creates.push(params);
          return { documentId: 'correccion-doc' };
        },
      };
    },
  };
  return { calls, strapi };
}

test('create acepta movimientos del tipo indicado, distintos y sin detalle previo', async (t) => {
  const movimiento = { id: 19, documentId: 'movimiento-doc', type: 'DEBE' };
  const corregido = { id: 20, documentId: 'corregido-doc', type: 'HABER' };
  const { calls, strapi } = makeCreateStrapi({
    movements: {
      [movimiento.documentId]: movimiento,
      [corregido.documentId]: corregido,
    },
  });
  setGlobalStrapi(t, strapi);

  const service = correccionServiceFactory({ strapi });
  const data = {
    type: 'DEBE',
    movimiento: movimiento.documentId,
    movimientoCorregido: corregido.documentId,
  };
  const result = await service.create({ data });

  assert.deepEqual(result, { documentId: 'correccion-doc' });
  assert.deepEqual(calls.creates, [{ status: 'published', data }]);
  assert.deepEqual(
    calls.queries.filter(({ uid }) => DETALLE_UIDS.includes(uid)).map(({ uid }) => uid),
    DETALLE_UIDS
  );
});

test('create rechaza tipo inválido, movimientos incompatibles o repetidos antes de crear la corrección', async (t) => {
  const movement = { id: 19, documentId: 'movimiento-doc', type: 'DEBE' };
  const corrected = { id: 20, documentId: 'corregido-doc', type: 'HABER' };
  const cases = [
    {
      name: 'tipo inválido',
      data: { type: 'OTRO', movimiento: movement.documentId, movimientoCorregido: corrected.documentId },
      error: /type debe ser DEBE o HABER/,
      movements: {},
    },
    {
      name: 'movimiento de tipo incorrecto',
      data: { type: 'HABER', movimiento: movement.documentId, movimientoCorregido: corrected.documentId },
      error: /El movimiento debe ser de tipo HABER/,
      movements: { [movement.documentId]: movement },
    },
    {
      name: 'movimiento corregido inexistente',
      data: { type: 'DEBE', movimiento: movement.documentId, movimientoCorregido: corrected.documentId },
      error: /movimientoCorregido no existe/,
      movements: { [movement.documentId]: movement },
    },
    {
      name: 'mismo movimiento en ambos campos',
      data: { type: 'DEBE', movimiento: movement.documentId, movimientoCorregido: movement.documentId },
      error: /movimientoCorregido debe ser distinto/,
      movements: { [movement.documentId]: movement },
    },
    {
      name: 'movimiento ya asociado a un detalle',
      data: { type: 'DEBE', movimiento: movement.documentId, movimientoCorregido: corrected.documentId },
      error: /ya está asociado a otro detalle/,
      movements: { [movement.documentId]: movement, [corrected.documentId]: corrected },
      associated: 'api::pago.pago',
    },
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async (t) => {
      const { calls, strapi } = makeCreateStrapi(scenario);
      setGlobalStrapi(t, strapi);

      const service = correccionServiceFactory({ strapi });
      await assert.rejects(service.create({ data: scenario.data }), scenario.error);
      assert.deepEqual(calls.creates, []);
    });
  }
});

test('listado pasa filtros, página y populate de movimiento corregido al helper de listado', async (t) => {
  const expected = { results: [{ documentId: 'correccion-doc' }], pagination: { page: 2 } };
  let received;
  const strapi = {
    contentType: () => ({}),
    db: {
      query: (uid) => {
        assert.equal(uid, CORRECCION_UID);
        return { findPage: async (params) => { received = params; return expected; } };
      },
    },
  };
  setGlobalStrapi(t, strapi);

  const service = correccionServiceFactory({ strapi });
  const desde = new Date('2026-01-01T00:00:00.000Z');
  const hasta = new Date('2026-02-01T00:00:00.000Z');
  assert.equal(await service.listado(2, { cuenta: 'cuenta-doc', desde, hasta }), expected);
  assert.deepEqual(received.where, {
    movimiento: { cuenta: { documentId: 'cuenta-doc' } },
    date: { $gte: desde, $lt: hasta },
  });
  assert.equal(received.page, 2);
  assert.deepEqual(received.populate.movimientoCorregido, { populate: { cuenta: true } });
});

test('movimientos devuelve hasta 200 movimientos recientes con sus cuentas', async (t) => {
  const expected = [{ documentId: 'movimiento-doc' }];
  let received;
  const strapi = {
    contentType: () => ({}),
    db: {
      query: (uid) => {
        assert.equal(uid, MOVIMIENTO_UID);
        return { findMany: async (params) => { received = params; return expected; } };
      },
    },
  };
  setGlobalStrapi(t, strapi);

  const service = correccionServiceFactory({ strapi });
  assert.equal(await service.movimientos(), expected);
  assert.deepEqual(received, {
    orderBy: { date: 'desc' },
    limit: 200,
    populate: { cuenta: true },
  });
});

test('registrar crea movimiento y corrección en una transacción con tipo, relaciones y descripción normalizada', async (t) => {
  const calls = { queries: [], movement: null, detail: null, transactions: 0 };
  const corrected = { id: 20, documentId: 'corregido-doc' };
  const result = { documentId: 'correccion-doc' };
  const strapi = {
    contentType: () => ({}),
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          if (uid === MOVIMIENTO_UID) return corrected;
          if (uid === CUENTA_UID) return { id: 4, documentId: 'cuenta-doc' };
          throw new Error(`Unexpected query: ${uid}`);
        },
      }),
      transaction: async (callback) => {
        calls.transactions += 1;
        return callback();
      },
    },
    service: (uid) => {
      assert.equal(uid, MOVIMIENTO_UID);
      return {
        create: async (params) => {
          calls.movement = params;
          return { documentId: 'nuevo-movimiento-doc' };
        },
      };
    },
    documents: (uid) => {
      assert.equal(uid, CORRECCION_UID);
      return {
        create: async (params) => {
          calls.detail = params;
          return result;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = correccionServiceFactory({ strapi });
  const date = '2026-11-25T03:00:00.000Z';
  assert.equal(await service.registrar({
    type: 'HABER',
    movimientoCorregido: corrected.documentId,
    cuenta: 'cuenta-doc',
    amount: 25.5,
    date,
    description: '  Ajuste  ',
  }, { id: 17 }), result);

  assert.equal(calls.transactions, 1);
  assert.deepEqual(calls.queries, [
    { uid: MOVIMIENTO_UID, params: { where: { documentId: corrected.documentId } } },
    { uid: CUENTA_UID, params: { where: { documentId: 'cuenta-doc' } } },
  ]);
  assert.deepEqual(calls.movement, {
    data: {
      date,
      type: 'HABER',
      amount: 25.5,
      currency: 'ARS',
      cuenta: 4,
      user: 17,
    },
  });
  assert.deepEqual(calls.detail, {
    data: {
      type: 'HABER',
      date,
      description: 'Ajuste',
      movimiento: 'nuevo-movimiento-doc',
      movimientoCorregido: corrected.documentId,
    },
    populate: ['movimiento', 'movimientoCorregido'],
  });
});

test('registrar rechaza tipo inválido o movimiento corregido ausente antes de crear movimientos', async (t) => {
  for (const scenario of [
    { type: 'OTRO', corrected: true, error: /type debe ser DEBE o HABER/ },
    { type: 'DEBE', corrected: false, error: /movimientoCorregido no existe/ },
  ]) {
    await t.test(scenario.error.source, async (t) => {
      let transactions = 0;
      let creates = 0;
      const strapi = {
        contentType: () => ({}),
        db: {
          query: () => ({ findOne: async () => (scenario.corrected ? { id: 20, documentId: 'corregido-doc' } : null) }),
          transaction: async (callback) => {
            transactions += 1;
            return callback();
          },
        },
        service: () => ({ create: async () => { creates += 1; } }),
        documents: () => ({ create: async () => { creates += 1; } }),
      };
      setGlobalStrapi(t, strapi);

      const service = correccionServiceFactory({ strapi });
      await assert.rejects(
        service.registrar({ type: scenario.type, movimientoCorregido: 'corregido-doc' }, { id: 17 }),
        scenario.error
      );
      assert.equal(transactions, 0);
      assert.equal(creates, 0);
    });
  }
});

test('cambiarCuenta transfiere el último movimiento y conserva el detalle', async (t) => {
  const calls = { updates: [], creates: [], deletes: [], transactions: 0 };
  const detalle = {
    id: 31,
    documentId: 'correccion-doc',
    movimiento: {
      id: 19,
      documentId: 'movimiento-original',
      type: 'DEBE',
      amount: 20,
      date: '2026-11-25T03:00:00.000Z',
      currency: 'ARS',
      cuenta: { id: 4 },
      user: { id: 17 },
    },
  };
  const populated = { ...detalle, movimiento: { documentId: 'movimiento-nuevo' } };
  const strapi = {
    contentType: () => ({}),
    db: {
      query: (uid) => {
        if (uid === CORRECCION_UID) {
          return {
            findOne: async () => detalle,
            update: async (params) => { calls.updates.push(params); },
          };
        }
        if (uid === CUENTA_UID) {
          return { findOne: async () => ({ id: 8, documentId: 'cuenta-destino' }) };
        }
        if (uid === MOVIMIENTO_UID) {
          return {
            findOne: async ({ where }) => {
              if (where.cuenta.id === 4) return { id: 19 };
              return { id: 12, saldo: 100 };
            },
          };
        }
        throw new Error(`Unexpected query: ${uid}`);
      },
      transaction: async (callback) => {
        calls.transactions += 1;
        return callback();
      },
    },
    documents: (uid) => {
      if (uid === MOVIMIENTO_UID) {
        return {
          create: async (params) => {
            calls.creates.push(params);
            return { id: 92, documentId: 'movimiento-nuevo' };
          },
          delete: async (params) => { calls.deletes.push(params); },
        };
      }
      assert.equal(uid, CORRECCION_UID);
      return { findOne: async (params) => {
        calls.findOne = params;
        return populated;
      } };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = correccionServiceFactory({ strapi });
  assert.equal(await service.cambiarCuenta('correccion-doc', 'cuenta-destino'), populated);

  assert.equal(calls.transactions, 1);
  assert.deepEqual(calls.creates, [{
    data: {
      date: detalle.movimiento.date,
      type: 'DEBE',
      amount: 20,
      currency: 'ARS',
      cuenta: 8,
      user: 17,
      saldo: 80,
    },
  }]);
  assert.deepEqual(calls.updates, [{ where: { id: 31 }, data: { movimiento: 92 } }]);
  assert.deepEqual(calls.deletes, [{ documentId: 'movimiento-original' }]);
  assert.deepEqual(calls.findOne, {
    documentId: 'correccion-doc',
    populate: ['movimiento', 'movimientoCorregido'],
  });
});
