const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setGlobalStrapi } = require('./harness.js');
const movimientoControllerFactory = require('../../../../../dist/src/api/movimiento/controllers/movimiento.js').default;

function mockCoreUpdate(t, controller, implementation) {
  const coreController = Object.getPrototypeOf(controller);
  const originalUpdate = coreController.update;
  coreController.update = implementation;
  t.after(() => {
    coreController.update = originalUpdate;
  });
}

test('update elimina saldo y user de data antes de delegar al update base', async (t) => {
  const baseResult = { data: { id: 1 } };
  let receivedContext;
  const strapi = {};
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  mockCoreUpdate(t, controller, async (ctx) => {
    receivedContext = ctx;
    return baseResult;
  });

  const ctx = {
    params: { documentId: 'mov-doc' },
    request: {
      body: {
        locale: 'es',
        data: {
          amount: 100,
          description: 'Ajuste',
          saldo: 999,
          user: 'user-no-autorizado',
        },
      },
    },
  };

  const result = await controller.update(ctx);

  assert.equal(result, baseResult);
  assert.equal(receivedContext, ctx);
  assert.deepEqual(ctx.request.body, {
    locale: 'es',
    data: { amount: 100, description: 'Ajuste' },
  });
});

test('update usa data vacío cuando el body es null', async (t) => {
  const strapi = {};
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  mockCoreUpdate(t, controller, async (ctx) => ctx.request.body);

  const ctx = {
    params: { documentId: 'mov-doc' },
    request: { body: null },
  };

  const result = await controller.update(ctx);

  assert.deepEqual(ctx.request.body, { data: {} });
  assert.equal(result, ctx.request.body);
});

test('update usa data vacío cuando el body no está definido', async (t) => {
  const strapi = {};
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  mockCoreUpdate(t, controller, async (ctx) => ctx.request.body);

  const ctx = {
    params: { documentId: 'mov-doc' },
    request: {},
  };

  const result = await controller.update(ctx);

  assert.deepEqual(ctx.request.body, { data: {} });
  assert.equal(result, ctx.request.body);
});

test('update propaga errores del update base', async (t) => {
  const error = new Error('Core update failed');
  const strapi = {};
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  mockCoreUpdate(t, controller, async () => {
    throw error;
  });

  const ctx = {
    params: { documentId: 'mov-doc' },
    request: { body: { data: { amount: 100 } } },
  };

  await assert.rejects(() => controller.update(ctx), (err) => err === error);
});
