const { test } = require('node:test');
const assert = require('node:assert/strict');
const reciboServiceFactory = require('../../../../../dist/src/api/recibo/services/recibo.js').default;

const RECIBO_UID = 'api::recibo.recibo';
const MOVIMIENTO_UID = 'api::movimiento.movimiento';
const CUENTA_UID = 'api::cuenta.cuenta';
const DETALLE_UIDS = [
  'api::aporte.aporte',
  'api::espontaneo.espontaneo',
  RECIBO_UID,
  'api::pago.pago',
  'api::correccion.correccion',
];
const POPULATE = ['movimiento'];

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

test('create acepta un movimiento HABER sin detalle previo', async (t) => {
  const movement = { id: 21, documentId: 'mov-doc', type: 'HABER' };
  const calls = [];
  let created;
  const strapi = {
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.push({ uid, params });
          return uid === MOVIMIENTO_UID ? movement : null;
        },
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = reciboServiceFactory({ strapi });
  mockCoreCreate(t, service, async (params) => {
    created = params;
    return { documentId: 'recibo-doc' };
  });
  const params = { data: { movimiento: 'mov-doc', nroComprobante: 'R-100' } };

  const result = await service.create(params);

  assert.deepEqual(result, { documentId: 'recibo-doc' });
  assert.equal(created, params);
  assert.deepEqual(calls, [
    { uid: MOVIMIENTO_UID, params: { where: { documentId: 'mov-doc' } } },
    ...DETALLE_UIDS.map((uid) => ({
      uid,
      params: { where: { movimiento: { id: movement.id } } },
    })),
  ]);
});

test('create rechaza referencias, tipo o asociaciones inválidas', async (t) => {
  const scenarios = [
    { name: 'movimiento obligatorio', data: {}, movement: null, error: /movimiento es obligatorio/ },
    {
      name: 'movimiento inexistente',
      data: { movimiento: 'mov-doc' },
      movement: null,
      error: /movimiento no existe/,
    },
    {
      name: 'movimiento no es HABER',
      data: { movimiento: 'mov-doc' },
      movement: { id: 21, type: 'DEBE' },
      error: /El movimiento debe ser de tipo HABER/,
    },
    {
      name: 'movimiento ya asociado',
      data: { movimiento: 'mov-doc' },
      movement: { id: 21, type: 'HABER' },
      duplicateUid: 'api::pago.pago',
      error: /El movimiento ya está asociado a otro detalle/,
    },
  ];

  for (const scenario of scenarios) {
    await t.test(scenario.name, async (t) => {
      let coreCreateCalls = 0;
      const strapi = {
        db: {
          query: (uid) => ({
            findOne: async () => {
              if (uid === MOVIMIENTO_UID) return scenario.movement;
              if (uid === scenario.duplicateUid) return { id: 99 };
              return null;
            },
          }),
        },
      };
      setGlobalStrapi(t, strapi);

      const service = reciboServiceFactory({ strapi });
      mockCoreCreate(t, service, async () => {
        coreCreateCalls += 1;
      });

      await assert.rejects(() => service.create({ data: scenario.data }), scenario.error);
      assert.equal(coreCreateCalls, 0);
    });
  }
});

// create
// test('Referencia al movimiento por `documentId` o `id`; referencia faltante y movimiento inexistente', () => {});
// test('Rechazo de tipo distinto de `HABER`', () => {});
// test('Movimiento asociado previamente a cada tipo de detalle', () => {});
// test('Verificar que la creación base no ocurra ante errores y que sus errores se propaguen', () => {});

test('listado aplica filtros y consulta recibos con las relaciones necesarias', async (t) => {
  const result = { results: [{ documentId: 'recibo-doc' }], pagination: { page: 2, total: 1 } };
  let received;
  const desde = new Date('2026-11-01T00:00:00');
  const hasta = new Date('2026-12-01T00:00:00');
  const strapi = {
    db: {
      query: (uid) => ({
        findPage: async (params) => {
          assert.equal(uid, RECIBO_UID);
          received = params;
          return result;
        },
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = reciboServiceFactory({ strapi });
  const actual = await service.listado(2, { cuenta: 'cuenta-doc', desde, hasta });

  assert.equal(actual, result);
  assert.deepEqual(received, {
    page: 2,
    pageSize: 10,
    where: {
      movimiento: { cuenta: { documentId: 'cuenta-doc' } },
      date: { $gte: desde, $lt: hasta },
    },
    orderBy: { date: 'desc' },
    populate: {
      movimiento: {
        populate: { cuenta: true, user: { select: ['id', 'firstname', 'lastname', 'email'] } },
      },
    },
  });
});

// listado
// test('Sin filtros, filtros parciales y cuenta con rango de fechas', () => {});
// test('Paginación y page size', () => {});
// test('`populate` del movimiento y sus relaciones de cuenta/usuario', () => {});
// test('Errores de consulta', () => {});

test('registrar crea un movimiento HABER y el recibo en una transacción', async (t) => {
  const cuenta = { id: 4, documentId: 'cuenta-doc' };
  const calls = { queries: [], transaction: 0, movement: null, recibo: null };
  const strapi = {
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          if (uid === CUENTA_UID) return cuenta;
          throw new Error(`Unexpected query: ${uid}`);
        },
      }),
      transaction: async (callback) => {
        calls.transaction += 1;
        return callback();
      },
    },
    service: (uid) => {
      assert.equal(uid, MOVIMIENTO_UID);
      return {
        create: async (params) => {
          calls.movement = params;
          return { documentId: 'mov-doc' };
        },
      };
    },
    documents: (uid) => ({
      create: async (params) => {
        assert.equal(uid, RECIBO_UID);
        calls.recibo = params;
        return { documentId: 'recibo-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = reciboServiceFactory({ strapi });
  const result = await service.registrar({
    nroComprobante: '  R-123  ',
    date: '2026-11-27T12:00:00.000Z',
    description: '  Donación recibida  ',
    amount: '125.50',
    cuenta: 'cuenta-doc',
  }, { id: 17 });

  assert.deepEqual(result, { documentId: 'recibo-doc' });
  assert.equal(calls.transaction, 1);
  assert.deepEqual(calls.queries, [
    { uid: CUENTA_UID, params: { where: { documentId: 'cuenta-doc' } } },
  ]);
  assert.deepEqual(calls.movement, {
    data: {
      date: '2026-11-27T12:00:00.000Z',
      type: 'HABER',
      amount: 125.5,
      currency: 'ARS',
      cuenta: cuenta.id,
      user: 17,
    },
  });
  assert.deepEqual(calls.recibo, {
    data: {
      date: '2026-11-27T12:00:00.000Z',
      description: 'Donación recibida',
      nroComprobante: 'R-123',
      movimiento: 'mov-doc',
    },
    populate: POPULATE,
  });
});

test('registrar rechaza comprobante, usuario, fecha, importe o cuenta inválidos', async (t) => {
  const validBody = {
    nroComprobante: 'R-456',
    date: '2026-11-27T12:00:00.000Z',
    amount: 50,
    cuenta: 'cuenta-doc',
  };
  const scenarios = [
    { name: 'comprobante faltante', body: { ...validBody, nroComprobante: '  ' }, user: { id: 17 }, error: /nroComprobante es obligatorio/ },
    { name: 'usuario faltante', body: validBody, user: undefined, error: /Usuario no autenticado/ },
    { name: 'fecha inválida', body: { ...validBody, date: 'no-es-fecha' }, user: { id: 17 }, error: /date es obligatoria/ },
    { name: 'importe inválido', body: { ...validBody, amount: 0 }, user: { id: 17 }, error: /amount debe ser mayor a cero/ },
    { name: 'cuenta faltante', body: { ...validBody, cuenta: undefined }, user: { id: 17 }, error: /cuenta es obligatoria/ },
    { name: 'cuenta inexistente', body: validBody, user: { id: 17 }, accountMissing: true, error: /cuenta no existe/ },
  ];

  for (const scenario of scenarios) {
    await t.test(scenario.name, async (t) => {
      const calls = { movementCreates: 0, reciboCreates: 0 };
      const strapi = {
        db: {
          query: (uid) => ({
            findOne: async () => {
              if (uid === CUENTA_UID) return scenario.accountMissing ? null : { id: 4 };
              throw new Error(`Unexpected query: ${uid}`);
            },
          }),
          transaction: async (callback) => callback(),
        },
        service: () => ({
          create: async () => {
            calls.movementCreates += 1;
            return { documentId: 'mov-doc' };
          },
        }),
        documents: () => ({
          create: async () => {
            calls.reciboCreates += 1;
            return { documentId: 'recibo-doc' };
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = reciboServiceFactory({ strapi });
      await assert.rejects(() => service.registrar(scenario.body, scenario.user), scenario.error);
      assert.equal(calls.movementCreates, 0);
      assert.equal(calls.reciboCreates, 0);
    });
  }
});

// registrar
// test('Comprobante obligatorio y trim de comprobante/descripción', () => {});
// test('Usuario ausente, cuenta faltante/inexistente, importe cero/negativo/no numérico y fecha faltante/inválida', () => {});
// test('Referencias de cuenta por `id` y `documentId`', () => {});
// test('Verificar transacción, payload del movimiento, payload del recibo, populate y propagación de errores', () => {});
// test('Fallos al crear movimiento o recibo sin dejar un recibo parcial', () => {});

test('update actualiza el recibo y captura auditoría del movimiento', async (t) => {
  const before = { documentId: 'recibo-doc', movimiento: { id: 31 } };
  const after = { documentId: 'recibo-doc', movimiento: { id: 31 }, description: 'Actualizado' };
  const result = { documentId: 'recibo-doc', description: 'Actualizado' };
  const documentCalls = [];
  let auditCall;
  let findOneCall = 0;
  const strapi = {
    documents: (uid) => {
      assert.equal(uid, RECIBO_UID);
      return {
        findOne: async (params) => {
          documentCalls.push({ method: 'findOne', params });
          findOneCall += 1;
          return findOneCall === 1 ? before : after;
        },
        update: async (params) => {
          documentCalls.push({ method: 'update', params });
          return result;
        },
      };
    },
    service: (uid) => {
      assert.equal(uid, 'api::audit-log.audit-log');
      return {
        captureAuditLog: async (...args) => {
          auditCall = args;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = reciboServiceFactory({ strapi });
  const actual = await service.update({
    documentId: 'recibo-doc',
    data: { description: 'Actualizado' },
    user: { id: 17 },
  });

  assert.equal(actual, result);
  assert.deepEqual(documentCalls, [
    { method: 'findOne', params: { documentId: 'recibo-doc', populate: POPULATE } },
    { method: 'update', params: { documentId: 'recibo-doc', data: { description: 'Actualizado' }, populate: POPULATE } },
    { method: 'findOne', params: { documentId: 'recibo-doc', populate: POPULATE } },
  ]);
  assert.deepEqual(auditCall, [before, after, 31, 17]);
});

test('update no captura auditoría cuando falta el usuario o el movimiento', async (t) => {
  const scenarios = [
    { name: 'sin usuario', before: { movimiento: { id: 31 } }, user: undefined },
    { name: 'sin movimiento', before: { movimiento: null }, user: { id: 17 } },
  ];

  for (const scenario of scenarios) {
    await t.test(scenario.name, async (t) => {
      let auditCalls = 0;
      let findOneCall = 0;
      const strapi = {
        documents: () => ({
          findOne: async () => {
            findOneCall += 1;
            return findOneCall === 1 ? scenario.before : { documentId: 'recibo-doc' };
          },
          update: async () => ({ documentId: 'recibo-doc' }),
        }),
        service: () => ({
          captureAuditLog: async () => {
            auditCalls += 1;
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = reciboServiceFactory({ strapi });
      const result = await service.update({
        documentId: 'recibo-doc',
        data: {},
        user: scenario.user,
      });

      assert.deepEqual(result, { documentId: 'recibo-doc' });
      assert.equal(auditCalls, 0);
    });
  }
});

// update()
// test('`documentId` obligatorio; actualización y resultado preservado', () => {});
// test('Auditoría cuando existen movimiento y usuario', () => {});
// test('No auditar si falta usuario, movimiento o su `id`', () => {});
// test('Errores en lectura inicial, actualización, lectura posterior y captura de auditoría', () => {});
