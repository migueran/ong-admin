const { test } = require('node:test');
const assert = require('node:assert/strict');
const pagoServiceFactory = require('../../../../../dist/src/api/pago/services/pago.js').default;

const PAGO_UID = 'api::pago.pago';
const MOVIMIENTO_UID = 'api::movimiento.movimiento';
const CUENTA_UID = 'api::cuenta.cuenta';
const PROVEEDOR_UID = 'api::proveedor.proveedor';
const DETALLE_UIDS = [
  'api::aporte.aporte',
  'api::espontaneo.espontaneo',
  'api::recibo.recibo',
  PAGO_UID,
  'api::correccion.correccion',
];
const POPULATE = ['proveedor', 'movimiento'];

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

test('create acepta un movimiento DEBE sin detalle previo', async (t) => {
  const movement = { id: 21, documentId: 'mov-doc', type: 'DEBE' };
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

  const service = pagoServiceFactory({ strapi });
  mockCoreCreate(t, service, async (params) => {
    created = params;
    return { documentId: 'pago-doc' };
  });
  const params = { data: { movimiento: 'mov-doc', nroComprobante: 'F-100' } };

  const result = await service.create(params);

  assert.deepEqual(result, { documentId: 'pago-doc' });
  assert.equal(created, params);
  assert.deepEqual(calls, [
    { uid: MOVIMIENTO_UID, params: { where: { documentId: 'mov-doc' } } },
    ...DETALLE_UIDS.map((uid) => ({
      uid,
      params: { where: { movimiento: { id: movement.id } } },
    })),
  ]);
});

test('create rechaza referencia, tipo o asociación inválidos', async (t) => {
  const scenarios = [
    { name: 'movimiento obligatorio', data: {}, movement: null, error: /movimiento es obligatorio/ },
    {
      name: 'movimiento inexistente',
      data: { movimiento: 'mov-doc' },
      movement: null,
      error: /movimiento no existe/,
    },
    {
      name: 'movimiento no es DEBE',
      data: { movimiento: 'mov-doc' },
      movement: { id: 21, type: 'HABER' },
      error: /El movimiento debe ser de tipo DEBE/,
    },
    {
      name: 'movimiento ya asociado',
      data: { movimiento: 'mov-doc' },
      movement: { id: 21, type: 'DEBE' },
      duplicateUid: 'api::recibo.recibo',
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

      const service = pagoServiceFactory({ strapi });
      mockCoreCreate(t, service, async () => {
        coreCreateCalls += 1;
      });

      await assert.rejects(() => service.create({ data: scenario.data }), scenario.error);
      assert.equal(coreCreateCalls, 0);
    });
  }
});

// create
// test('Referencia al movimiento por `documentId` y por `id`; referencia faltante o movimiento inexistente', async (t) => {});
// test('Rechazo de tipo distinto de `DEBE`', async (t) => {});
// test('Comprobación de asociación previa en cada tipo de detalle: aporte, espontáneo, recibo, pago y corrección', async (t) => {});
// test('Verificar que `super.create` no se llama en los rechazos y que los errores de Strapi se propagan', async (t) => {});

test('listado aplica filtros y consulta los pagos con proveedor poblado', async (t) => {
  const result = { results: [{ documentId: 'pago-doc' }], pagination: { page: 2, total: 1 } };
  let received;
  const desde = new Date('2026-11-01T00:00:00');
  const hasta = new Date('2026-12-01T00:00:00');
  const strapi = {
    db: {
      query: (uid) => ({
        findPage: async (params) => {
          assert.equal(uid, PAGO_UID);
          received = params;
          return result;
        },
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = pagoServiceFactory({ strapi });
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
      proveedor: true,
      movimiento: {
        populate: { cuenta: true, user: { select: ['id', 'firstname', 'lastname', 'email'] } },
      },
    },
  });
});

// listado
// test('Cuenta, fechas desde/hasta, ambos filtros y filtros vacíos', async (t) => {});
// test('Orden, page size, relaciones pobladas y propagación de errores', async (t) => {});
// test('Verificar específicamente el `populate` del proveedor', async (t) => {});

test('registrar crea el movimiento y el pago con proveedor existente dentro de una transacción', async (t) => {
  const cuenta = { id: 4, documentId: 'cuenta-doc' };
  const proveedor = { id: 8, documentId: 'proveedor-doc' };
  const calls = { queries: [], transaction: 0, movement: null, pago: null };
  const strapi = {
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          if (uid === CUENTA_UID) return cuenta;
          if (uid === PROVEEDOR_UID) return proveedor;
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
        if (uid === PAGO_UID) {
          calls.pago = params;
          return { documentId: 'pago-doc' };
        }
        throw new Error(`Unexpected document create: ${uid}`);
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = pagoServiceFactory({ strapi });
  const result = await service.registrar({
    nroComprobante: '  FC-123  ',
    date: '2026-11-27T12:00:00.000Z',
    description: '  Pago de servicios  ',
    amount: '125.50',
    cuenta: 'cuenta-doc',
    proveedor: 'proveedor-doc',
  }, { id: 17 });

  assert.deepEqual(result, { documentId: 'pago-doc' });
  assert.equal(calls.transaction, 1);
  assert.deepEqual(calls.queries, [
    { uid: CUENTA_UID, params: { where: { documentId: 'cuenta-doc' } } },
    { uid: PROVEEDOR_UID, params: { where: { documentId: 'proveedor-doc' } } },
  ]);
  assert.deepEqual(calls.movement, {
    data: {
      date: '2026-11-27T12:00:00.000Z',
      type: 'DEBE',
      amount: 125.5,
      currency: 'ARS',
      cuenta: cuenta.id,
      user: 17,
    },
  });
  assert.deepEqual(calls.pago, {
    data: {
      nroComprobante: 'FC-123',
      date: '2026-11-27T12:00:00.000Z',
      description: 'Pago de servicios',
      proveedor: proveedor.documentId,
      movimiento: 'mov-doc',
    },
    populate: POPULATE,
  });
});

test('registrar crea y normaliza un proveedor nuevo', async (t) => {
  const proveedorNuevo = { documentId: 'proveedor-nuevo' };
  let proveedorData;
  let pagoData;
  const strapi = {
    db: {
      query: (uid) => ({
        findOne: async () => uid === CUENTA_UID ? { id: 4 } : null,
      }),
      transaction: async (callback) => callback(),
    },
    service: () => ({
      create: async () => ({ documentId: 'mov-doc' }),
    }),
    documents: (uid) => ({
      create: async (params) => {
        if (uid === PROVEEDOR_UID) {
          proveedorData = params;
          return proveedorNuevo;
        }
        if (uid === PAGO_UID) {
          pagoData = params;
          return { documentId: 'pago-doc' };
        }
        throw new Error(`Unexpected document create: ${uid}`);
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = pagoServiceFactory({ strapi });
  await service.registrar({
    nroComprobante: 'FC-456',
    date: '2026-11-27T12:00:00.000Z',
    amount: 50,
    cuenta: 'cuenta-doc',
    proveedorNuevo: {
      name: '  Proveedor nuevo  ',
      cuit: '  20-123  ',
      domicilio: '  Calle 1  ',
      mail: '  proveedor@example.com  ',
      phone: '  555-0100  ',
      description: '  Servicios  ',
    },
  }, { id: 17 });

  assert.deepEqual(proveedorData, {
    data: {
      name: 'Proveedor nuevo',
      cuit: '20-123',
      domicilio: 'Calle 1',
      mail: 'proveedor@example.com',
      phone: '555-0100',
      description: 'Servicios',
    },
  });
  assert.deepEqual(pagoData.data, {
    nroComprobante: 'FC-456',
    date: '2026-11-27T12:00:00.000Z',
    description: undefined,
    proveedor: 'proveedor-nuevo',
    movimiento: 'mov-doc',
  });
});

test('registrar rechaza comprobante, usuario, movimiento, cuenta y proveedor inválidos', async (t) => {
  const validBody = {
    nroComprobante: 'FC-789',
    date: '2026-11-27T12:00:00.000Z',
    amount: 50,
    cuenta: 'cuenta-doc',
    proveedor: 'proveedor-doc',
  };
  const scenarios = [
    { name: 'comprobante faltante', body: { ...validBody, nroComprobante: '  ' }, user: { id: 17 }, error: /nroComprobante es obligatorio/ },
    { name: 'usuario faltante', body: validBody, user: undefined, error: /Usuario no autenticado/ },
    { name: 'fecha inválida', body: { ...validBody, date: 'no-es-fecha' }, user: { id: 17 }, error: /date es obligatoria/ },
    { name: 'importe inválido', body: { ...validBody, amount: 0 }, user: { id: 17 }, error: /amount debe ser mayor a cero/ },
    { name: 'cuenta faltante', body: { ...validBody, cuenta: undefined }, user: { id: 17 }, error: /cuenta es obligatoria/ },
    { name: 'cuenta inexistente', body: validBody, user: { id: 17 }, accountMissing: true, error: /cuenta no existe/ },
    { name: 'proveedor faltante', body: { ...validBody, proveedor: undefined }, user: { id: 17 }, error: /proveedor es obligatorio/ },
    { name: 'proveedor inexistente', body: validBody, user: { id: 17 }, providerMissing: true, error: /proveedor no existe/ },
    {
      name: 'nombre del proveedor nuevo faltante',
      body: { ...validBody, proveedorNuevo: { name: '  ' } },
      user: { id: 17 },
      error: /El nombre del proveedor nuevo es obligatorio/,
    },
  ];

  for (const scenario of scenarios) {
    await t.test(scenario.name, async (t) => {
      const calls = { movementCreates: 0, pagoCreates: 0, proveedorCreates: 0 };
      const strapi = {
        db: {
          query: (uid) => ({
            findOne: async () => {
              if (uid === CUENTA_UID) return scenario.accountMissing ? null : { id: 4 };
              if (uid === PROVEEDOR_UID) return scenario.providerMissing ? null : { documentId: 'proveedor-doc' };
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
        documents: (uid) => ({
          create: async () => {
            if (uid === PROVEEDOR_UID) calls.proveedorCreates += 1;
            if (uid === PAGO_UID) calls.pagoCreates += 1;
            return { documentId: 'doc' };
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = pagoServiceFactory({ strapi });
      await assert.rejects(() => service.registrar(scenario.body, scenario.user), scenario.error);
      assert.equal(calls.pagoCreates, 0);
      assert.equal(calls.proveedorCreates, 0);
      assert.equal(
        calls.movementCreates,
        ['proveedor faltante', 'proveedor inexistente', 'nombre del proveedor nuevo faltante'].includes(scenario.name) ? 1 : 0
      );
    });
  }
});

// registrar
// test('Comprobante obligatorio y trim de campos de texto.', async (t) => {});
// test('Proveedor existente por `id` y `documentId`; proveedor ausente o inexistente.', async (t) => {});
// test('Proveedor nuevo con nombre válido; nombre faltante; campos opcionales vacíos.', async (t) => {});
// test('Usuario no autenticado, cuenta ausente/inexistente, importe inválido y fecha inválida.', async (t) => {});
// test('Orden de operaciones y rollback ante fallos al crear proveedor o pago.', async (t) => {});
// test('Verificar movimiento `DEBE`, moneda `ARS`, importe, cuenta, usuario, relación al movimiento y populate final.', async (t) => {});

test('update actualiza el pago y captura auditoría del movimiento', async (t) => {
  const before = { documentId: 'pago-doc', movimiento: { id: 31 } };
  const after = { documentId: 'pago-doc', movimiento: { id: 31 }, description: 'Actualizado' };
  const result = { documentId: 'pago-doc', description: 'Actualizado' };
  const documentCalls = [];
  let auditCall;
  let findOneCall = 0;
  const strapi = {
    documents: (uid) => {
      assert.equal(uid, PAGO_UID);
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

  const service = pagoServiceFactory({ strapi });
  const actual = await service.update({
    documentId: 'pago-doc',
    data: { description: 'Actualizado' },
    user: { id: 17 },
  });

  assert.equal(actual, result);
  assert.deepEqual(documentCalls, [
    { method: 'findOne', params: { documentId: 'pago-doc', populate: POPULATE } },
    { method: 'update', params: { documentId: 'pago-doc', data: { description: 'Actualizado' }, populate: POPULATE } },
    { method: 'findOne', params: { documentId: 'pago-doc', populate: POPULATE } },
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
            return findOneCall === 1 ? scenario.before : { documentId: 'pago-doc' };
          },
          update: async () => ({ documentId: 'pago-doc' }),
        }),
        service: () => ({
          captureAuditLog: async () => {
            auditCalls += 1;
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = pagoServiceFactory({ strapi });
      const result = await service.update({
        documentId: 'pago-doc',
        data: {},
        user: scenario.user,
      });

      assert.deepEqual(result, { documentId: 'pago-doc' });
      assert.equal(auditCalls, 0);
    });
  }
});

// update
// test('`documentId` obligatorio; actualización y resultado preservado.', async (t) => {});
// test('Auditoría cuando existen movimiento y usuario; no auditar cuando falta cualquiera de ellos o el movimiento no tiene `id`.', async (t) => {});
// test('Errores de lectura inicial, actualización, lectura posterior y captura de auditoría.', async (t) => {});
