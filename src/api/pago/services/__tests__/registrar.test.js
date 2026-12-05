const { test } = require('node:test');
const assert = require('node:assert/strict');
const pagoServiceFactory = require('../../../../../dist/src/api/pago/services/pago.js').default;

const { setGlobalStrapi, CUENTA_UID, PROVEEDOR_UID, MOVIMIENTO_UID, PAGO_UID, POPULATE } = require('./harness.js');

test('el esquema de pago no almacena fecha ni bloqueo propios', () => {
  const pago = require('../../content-types/pago/schema.json');
  const movimiento = require('../../../movimiento/content-types/movimiento/schema.json');
  assert.equal(Object.hasOwn(pago.attributes, 'date'), false);
  assert.equal(Object.hasOwn(pago.attributes, 'bloqueado'), false);
  assert.equal(movimiento.attributes.date.required, true);
  assert.equal(movimiento.attributes.bloqueado.type, 'boolean');
});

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
      description: 'Pago de servicios',
      proveedor: proveedor.documentId,
      movimiento: 'mov-doc',
    },
    populate: POPULATE,
  });
  assert.equal(Object.hasOwn(calls.pago.data, 'date'), false);
  assert.equal(Object.hasOwn(calls.pago.data, 'bloqueado'), false);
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
