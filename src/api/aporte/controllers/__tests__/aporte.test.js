const { test } = require('node:test');
const assert = require('node:assert/strict');
const aporteControllerFactory = require('../../../../../dist/src/api/aporte/controllers/aporte.js').default;

const APORTE_UID = 'api::aporte.aporte';

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

test('registrar responde 201 con el aporte creado y pasa el usuario autenticado al servicio', async (t) => {
  const aporte = { documentId: 'aporte-doc' };
  let received;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => {
      assert.equal(uid, APORTE_UID);
      return {
        registrar: async (body, user) => {
          received = { body, user };
          return aporte;
        },
      };
    },
  };
  const controller = aporteControllerFactory({ strapi });
  const ctx = {
    request: { body: { grupo: 'grupo-doc', amount: 125.5 } },
    state: { user: { id: 17 } },
  };

  await controller.registrar(ctx);

  assert.equal(ctx.status, 201);
  assert.deepEqual(ctx.body, { data: aporte });
  assert.deepEqual(received, {
    body: { grupo: 'grupo-doc', amount: 125.5 },
    user: { id: 17 },
  });
});

test('update del controlador pasa documentId, data y usuario al servicio', async (t) => {
  const result = { documentId: 'aporte-doc' };
  let received;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => {
      assert.equal(uid, APORTE_UID);
      return {
        update: async (params) => {
          received = params;
          return result;
        },
      };
    },
  };
  const controller = aporteControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'aporte-doc' },
    request: { body: { data: { description: 'actualizado' } } },
    state: { user: { id: 17 } },
  };

  await controller.update(ctx);

  assert.deepEqual(received, {
    documentId: 'aporte-doc',
    data: { description: 'actualizado' },
    user: { id: 17 },
  });
  assert.deepEqual(ctx.body, { data: result });
});
