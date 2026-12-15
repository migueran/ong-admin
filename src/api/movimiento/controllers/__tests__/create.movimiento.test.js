const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setGlobalStrapi } = require('./harness.js');
const movimientoControllerFactory = require('../../../../../dist/src/api/movimiento/controllers/movimiento.js').default;

function mockCoreCreate(t, controller, implementation) {
  const coreController = Object.getPrototypeOf(controller);
  const originalCreate = coreController.create;
  coreController.create = implementation;
  t.after(() => {
    coreController.create = originalCreate;
  });
}

test('create rechaza usuarios no autenticados', async (t) => {
  let baseCreateCalled = false;
  const unauthorizedResult = { status: 401 };
  const strapi = {};
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  mockCoreCreate(t, controller, async () => {
    baseCreateCalled = true;
  });

  const ctx = {
    state: {},
    request: { body: { data: { amount: 100 } } },
    unauthorized: (message) => {
      assert.equal(message, 'Se requiere un usuario autenticado');
      return unauthorizedResult;
    },
  };

  const result = await controller.create(ctx);

  assert.equal(result, unauthorizedResult);
  assert.equal(baseCreateCalled, false);
  assert.deepEqual(ctx.request.body, { data: { amount: 100 } });
});

test('create agrega el documentId del usuario a data y delega al create base', async (t) => {
  const baseResult = { data: { id: 1 } };
  let receivedContext;
  const strapi = {};
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  mockCoreCreate(t, controller, async (ctx) => {
    receivedContext = ctx;
    return baseResult;
  });

  const ctx = {
    state: { user: { id: 10, documentId: 'user-doc-10' } },
    request: {
      body: {
        locale: 'es',
        data: { amount: 100, type: 'HABER', user: 'user-provided' },
      },
    },
  };

  const result = await controller.create(ctx);

  assert.equal(result, baseResult);
  assert.equal(receivedContext, ctx);
  assert.deepEqual(ctx.request.body, {
    locale: 'es',
    data: { amount: 100, type: 'HABER', user: 'user-doc-10' },
  });
});

test('create crea data con el usuario cuando el body no trae data', async (t) => {
  const strapi = {};
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  mockCoreCreate(t, controller, async (ctx) => ctx.request.body);

  const ctx = {
    state: { user: { documentId: 'user-doc-20' } },
    request: {},
  };

  const result = await controller.create(ctx);

  assert.deepEqual(ctx.request.body, { data: { user: 'user-doc-20' } });
  assert.equal(result, ctx.request.body);
});

test('create propaga errores del create base', async (t) => {
  const error = new Error('Core create failed');
  const strapi = {};
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  mockCoreCreate(t, controller, async () => {
    throw error;
  });

  const ctx = {
    state: { user: { documentId: 'user-doc-30' } },
    request: { body: { data: { amount: 100 } } },
  };

  await assert.rejects(() => controller.create(ctx), (err) => err === error);
});
