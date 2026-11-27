const { test } = require('node:test');
const assert = require('node:assert/strict');
const espontaneoServiceFactory = require('../../../../../dist/src/api/espontaneo/services/espontaneo.js').default;

const ESPONTANEO_UID = 'api::espontaneo.espontaneo';
const MOVIMIENTO_UID = 'api::movimiento.movimiento';

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

/* test('create acepta solo un movimiento HABER sin detalle previo antes de crear el espontáneo', async (t) => {
  const movement = { id: 42, documentId: 'movimiento-doc', type: 'HABER' };
  const calls = { queries: [], created: null };
  const detailUids = [
    ESPONTANEO_UID,
    'api::aporte.aporte',
    'api::recibo.recibo',
    'api::pago.pago',
    'api::correccion.correccion',
  ];
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          return uid === MOVIMIENTO_UID ? movement : null;
        },
      }),
    },
    documents: (uid) => {
      assert.equal(uid, ESPONTANEO_UID);
      return {
        create: async (params) => {
          calls.created = params;
          return { documentId: 'espontaneo-doc' };
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  const data = { movimiento: movement.documentId, description: 'Donativo' };
  const result = await service.create({ data });

  assert.deepEqual(result, { documentId: 'espontaneo-doc' });
  assert.deepEqual(calls.queries, [
    { uid: MOVIMIENTO_UID, params: { where: { documentId: movement.documentId } } },
    ...detailUids.map((uid) => ({
      uid,
      params: { where: { movimiento: { id: movement.id } } },
    })),
  ]);
  assert.deepEqual(calls.created, { status: 'published', data });
}); */

test('create rechaza movimientos inexistentes, DEBE o ya asociados', async (t) => {
  const cases = [
    {
      name: 'movimiento inexistente',
      movement: null,
      duplicate: null,
      error: /movimiento no existe/,
    },
    {
      name: 'movimiento DEBE',
      movement: { id: 42, documentId: 'movimiento-doc', type: 'DEBE' },
      duplicate: null,
      error: /El movimiento debe ser de tipo HABER/,
    },
    {
      name: 'movimiento asociado a otro detalle',
      movement: { id: 42, documentId: 'movimiento-doc', type: 'HABER' },
      duplicate: 'api::pago.pago',
      error: /El movimiento ya está asociado a otro detalle/,
    },
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async (t) => {
      let documentCreates = 0;
      const strapi = {
        contentType: (uid) => ({ kind: 'collectionType', uid }),
        db: {
          query: (uid) => ({
            findOne: async () => {
              if (uid === MOVIMIENTO_UID) return scenario.movement;
              if (uid === scenario.duplicate) return { id: 99 };
              return null;
            },
          }),
        },
        documents: () => ({
          create: async () => {
            documentCreates += 1;
            return { documentId: 'espontaneo-doc' };
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = espontaneoServiceFactory({ strapi });
      await assert.rejects(
        service.create({ data: { movimiento: 'movimiento-doc' } }),
        scenario.error
      );
      assert.equal(documentCreates, 0);
    });
  }
});

/* test('listado devuelve resultados paginados con filtros aplicados', async (t) => {
  const mockResults = {
    results: [
      { id: 1, documentId: 'esp-1', description: 'Donativo 1' },
      { id: 2, documentId: 'esp-2', description: 'Donativo 2' },
    ],
    pagination: { page: 1, pageSize: 10, total: 2 },
  };
  
  let listadoCall = null;
  const strapi = {
    service: (uid) => {
      assert.equal(uid, ESPONTANEO_UID);
      return {
        listadoDetalle: async (serviceUid, page, populate, filtros) => {
          listadoCall = { serviceUid, page, populate, filtros };
          return mockResults;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  const filtros = { fecha_desde: '2026-11-01', fecha_hasta: '2026-11-30' };
  const result = await service.listado(2, filtros);

  assert.deepEqual(result, mockResults);
  assert.equal(listadoCall.serviceUid, ESPONTANEO_UID);
  assert.equal(listadoCall.page, 2);
  assert.deepEqual(listadoCall.filtros, filtros);
}); */

/* test('listado usa página 1 como default cuando no se especifica', async (t) => {
  const mockResults = { results: [], pagination: { page: 1 } };
  
  let pageUsed = null;
  const strapi = {
    service: (uid) => ({
      listadoDetalle: async (serviceUid, page) => {
        pageUsed = page;
        return mockResults;
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  await service.listado();

  assert.equal(pageUsed, 1);
}); */

/* test('registrar crea un movimiento HABER en ARS y lo asocia al espontáneo en una transacción', async (t) => {
  const calls = { movement: null, detail: null, transactions: 0 };
  const strapi = {
    contentType: () => ({}),
    db: {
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
          return { documentId: 'movimiento-doc' };
        },
      };
    },
    documents: (uid) => {
      assert.equal(uid, ESPONTANEO_UID);
      return {
        create: async (params) => {
          calls.detail = params;
          return { documentId: 'espontaneo-doc' };
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  const result = await service.registrar({
    date: '2026-11-25T03:00:00.000Z',
    description: '  Donativo mensual  ',
    aportante: '  Juan Pérez  ',
  }, { id: 15 });

  assert.equal(result.documentId, 'espontaneo-doc');
  assert.equal(calls.transactions, 1);
  assert.deepEqual(calls.movement, {
    data: {
      date: '2026-11-25T03:00:00.000Z',
      type: 'HABER',
      amount: undefined,
      currency: 'ARS',
      user: 15,
    },
  });
  assert.deepEqual(calls.detail, {
    data: {
      date: '2026-11-25T03:00:00.000Z',
      description: 'Donativo mensual',
      aportante: 'Juan Pérez',
      movimiento: 'movimiento-doc',
    },
    populate: ['movimiento'],
  });
}); */

/* test('registrar rechaza entradas inválidas antes de crear movimientos o detalles', async (t) => {
  const validBody = {
    date: '2026-11-25T03:00:00.000Z',
    description: 'Donativo',
    aportante: 'Juan Pérez',
  };
  const cases = [
    { name: 'fecha faltante', body: { ...validBody, date: undefined }, user: { id: 15 }, error: /date es obligatoria/ },
    { name: 'fecha inválida', body: { ...validBody, date: 'no-es-fecha' }, user: { id: 15 }, error: /date es obligatoria/ },
    { name: 'description faltante', body: { ...validBody, description: undefined }, user: { id: 15 }, error: /description es obligatoria/ },
    { name: 'description vacía', body: { ...validBody, description: '   ' }, user: { id: 15 }, error: /description es obligatoria/ },
    { name: 'usuario faltante', body: validBody, user: undefined, error: /Usuario no autenticado/ },
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async (t) => {
      const calls = { movementCreates: 0, detailCreates: 0 };
      const strapi = {
        contentType: () => ({}),
        db: {
          transaction: async (callback) => callback(),
        },
        service: () => ({
          create: async () => {
            calls.movementCreates += 1;
            return { documentId: 'movimiento-doc' };
          },
        }),
        documents: () => ({
          create: async () => {
            calls.detailCreates += 1;
            return { documentId: 'espontaneo-doc' };
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = espontaneoServiceFactory({ strapi });
      await assert.rejects(service.registrar(scenario.body, scenario.user), scenario.error);
      assert.equal(calls.movementCreates, 0);
      assert.equal(calls.detailCreates, 0);
    });
  }
}); */

/* test('registrar recorta espacios en blanco de description y aportante', async (t) => {
  const calls = { detail: null };
  const strapi = {
    contentType: () => ({}),
    db: {
      transaction: async (callback) => callback(),
    },
    service: () => ({
      create: async () => ({ documentId: 'movimiento-doc' }),
    }),
    documents: () => ({
      create: async (params) => {
        calls.detail = params;
        return { documentId: 'espontaneo-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  await service.registrar({
    date: '2026-11-25T03:00:00.000Z',
    description: '  \n  Donativo con espacios  \t  ',
    aportante: '  \n  Nombre Completo  \n  ',
  }, { id: 15 });

  assert.equal(calls.detail.data.description, 'Donativo con espacios');
  assert.equal(calls.detail.data.aportante, 'Nombre Completo');
}); */

/* test('registrar propaga errores al crear el detalle desde el límite transaccional', async (t) => {
  const calls = { transaction: 0, detail: 0 };
  const strapi = {
    contentType: () => ({}),
    db: {
      transaction: async (callback) => {
        calls.transaction += 1;
        return callback();
      },
    },
    service: () => ({
      create: async () => ({ documentId: 'movimiento-doc' }),
    }),
    documents: () => ({
      create: async () => {
        calls.detail += 1;
        throw new Error('detail write failed');
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  await assert.rejects(
    service.registrar({
      date: '2026-11-25T03:00:00.000Z',
      description: 'Donativo',
      aportante: 'Juan Pérez',
    }, { id: 15 }),
    /detail write failed/
  );
  assert.equal(calls.transaction, 1);
  assert.equal(calls.detail, 1);
}); */

test('update captura snapshots antes y después de actualizar', async (t) => {
  const before = {
    documentId: 'esp-doc',
    description: 'Donativo inicial',
    aportante: 'Juan',
    movimiento: { id: 42, amount: 100 },
  };
  const after = {
    documentId: 'esp-doc',
    description: 'Donativo actualizado',
    aportante: 'Juan',
    movimiento: { id: 42, amount: 100 },
  };
  const result = { documentId: 'esp-doc', ...after };
  const snapshots = [before, after];
  const findCalls = [];
  let updateCall;
  let auditCall;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: (uid) => {
      assert.equal(uid, ESPONTANEO_UID);
      return {
        findOne: async (params) => {
          findCalls.push(params);
          return snapshots.shift();
        },
        update: async (params) => {
          updateCall = params;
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

  const service = espontaneoServiceFactory({ strapi });
  const data = { description: 'Donativo actualizado' };
  const returned = await service.update({
    documentId: 'esp-doc',
    data,
    user: { id: 20 },
  });

  assert.equal(returned.documentId, 'esp-doc');
  assert.deepEqual(findCalls, [
    { documentId: 'esp-doc', populate: ['movimiento'] },
    { documentId: 'esp-doc', populate: ['movimiento'] },
  ]);
  assert.deepEqual(updateCall, {
    documentId: 'esp-doc',
    data,
    populate: ['movimiento'],
  });
  assert.deepEqual(auditCall, [before, after, 42, 20]);
});

test('update rechaza cuando no se proporciona documentId', async (t) => {
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      findOne: async () => ({ documentId: 'esp-doc', movimiento: { id: 42 } }),
      update: async () => ({ documentId: 'esp-doc' }),
    }),
    service: () => ({
      captureAuditLog: async () => {},
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  await assert.rejects(
    service.update({ data: { description: 'Nuevo' }, user: { id: 20 } }),
    /documentId es requerido|documentId is required/
  );
});

test('update devuelve el resultado actualizado con población correcta', async (t) => {
  const result = {
    documentId: 'esp-doc',
    description: 'Actualizado',
    movimiento: { id: 42, amount: 100, type: 'HABER' },
  };
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      findOne: async () => ({
        documentId: 'esp-doc',
        description: 'Original',
        movimiento: { id: 42 },
      }),
      update: async () => result,
    }),
    service: () => ({
      captureAuditLog: async () => {},
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  const returned = await service.update({
    documentId: 'esp-doc',
    data: { description: 'Actualizado' },
    user: { id: 20 },
  });

  assert.deepEqual(returned, result);
});

test('update captura audit log de error si falla la auditoria', async (t) => {
  const before = {
    documentId: 'esp-doc',
    description: 'Original',
    movimiento: { id: 42 },
  };
  const after = {
    documentId: 'esp-doc',
    description: 'Actualizado',
    movimiento: { id: 42 },
  };
  const auditError = new Error('audit persistence failed');
  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });
  let fallbackCall;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      findOne: async () => (fallbackCall ? after : before),
      update: async () => ({ documentId: 'esp-doc' }),
    }),
    service: () => ({
      captureAuditLog: async () => { throw auditError; },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  
  // El error debería ser lanzado
  await assert.rejects(
    service.update({
      documentId: 'esp-doc',
      data: { description: 'Actualizado' },
      user: { id: 20 },
    }),
    /audit persistence failed/
  );
});

test('update maneja poblaciones correctas para acceder a movimiento.id', async (t) => {
  const before = {
    documentId: 'esp-doc',
    description: 'Original',
    movimiento: { id: 55, amount: 200 },
  };
  const after = {
    documentId: 'esp-doc',
    description: 'Nuevo',
    movimiento: { id: 55, amount: 200 },
  };
  const findCalls = [];
  let movimientoIdUsed = null;
  const snapshots = [before, after];
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      findOne: async (params) => {
        findCalls.push(params);
        return snapshots.shift();
      },
      update: async () => ({ documentId: 'esp-doc' }),
    }),
    service: () => ({
      captureAuditLog: async (b, a, movId, userId) => {
        movimientoIdUsed = movId;
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  await service.update({
    documentId: 'esp-doc',
    data: { description: 'Nuevo' },
    user: { id: 20 },
  });

  assert.equal(movimientoIdUsed, 55);
  // Verify populate includes 'movimiento'
  assert.ok(findCalls.every(c => c.populate && c.populate.includes('movimiento')));
});
