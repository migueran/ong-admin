const { test } = require('node:test');
const assert = require('node:assert/strict');
const espontaneoControllerFactory = require('../../../../../dist/src/api/espontaneo/controllers/espontaneo.js').default;
const { setGlobalStrapi } = require('./harness.js');

const ESPONTANEO_UID = 'api::espontaneo.espontaneo';

test('update del controlador pasa documentId, data y usuario al servicio', async (t) => {
  const result = { documentId: 'esp-doc', description: 'Actualizado' };
  let received;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => {
      assert.equal(uid, ESPONTANEO_UID);
      return {
        update: async (params) => {
          received = params;
          return result;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'esp-doc' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 20 } },
  };

  await controller.update(ctx);

  assert.deepEqual(received, {
    documentId: 'esp-doc',
    data: { description: 'Actualizado' },
    user: { id: 20 },
  });
  assert.deepEqual(ctx.body, { data: result });
});

test('update envuelve la respuesta en { data: ... }', async (t) => {
  const result = { documentId: 'esp-doc', description: 'Actualizado' };
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async () => result,
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'esp-doc' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 20 } },
  };

  await controller.update(ctx);

  assert.deepEqual(ctx.body, { data: result });
});

test('update pasa todos los parámetros originales del contexto', async (t) => {
  let received;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        received = params;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'esp-doc', extra: 'param' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 20 } },
  };

  await controller.update(ctx);

  // Verifica que se pasen todos los parámetros usando spread (...ctx.params)
  assert.equal(received.documentId, 'esp-doc');
  assert.equal(received.extra, 'param');
  assert.deepEqual(received.data, { description: 'Actualizado' });
  assert.deepEqual(received.user, { id: 20 });
});

test('update extrae data de ctx.request.body?.data correctamente', async (t) => {
  let dataReceived = null;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        dataReceived = params.data;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'esp-doc' },
    request: { body: { data: { description: 'Nuevo', aportante: 'Juan' } } },
    state: { user: { id: 20 } },
  };

  await controller.update(ctx);

  assert.deepEqual(dataReceived, { description: 'Nuevo', aportante: 'Juan' });
});

test('update maneja body nulo o undefined pasando undefined como data', async (t) => {
  let dataReceived = 'NOT_SET';
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        dataReceived = params.data;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'esp-doc' },
    request: { body: null },
    state: { user: { id: 20 } },
  };

  await controller.update(ctx);

  assert.equal(dataReceived, undefined);
});

test('update maneja body.data undefined pasando undefined', async (t) => {
  let dataReceived = 'NOT_SET';
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        dataReceived = params.data;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'esp-doc' },
    request: { body: { data: undefined } },
    state: { user: { id: 20 } },
  };

  await controller.update(ctx);

  assert.equal(dataReceived, undefined);
});

test('update pasa el usuario autenticado al servicio', async (t) => {
  let userReceived = null;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        userReceived = params.user;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'esp-doc' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 20, email: 'user@example.com', role: 'admin' } },
  };

  await controller.update(ctx);

  assert.deepEqual(userReceived, { id: 20, email: 'user@example.com', role: 'admin' });
});

test('update propaga errores del servicio', async (t) => {
  const error = new Error('Service update error');
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async () => {
        throw error;
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'esp-doc' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 20 } },
  };

  await assert.rejects(
    controller.update(ctx),
    (err) => err === error
  );
});

test('update devuelve el resultado del servicio sin modificar', async (t) => {
  const result = {
    documentId: 'esp-doc',
    description: 'Actualizado',
    aportante: 'Juan',
    movimiento: { id: 42, amount: 500 },
  };
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async () => result,
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'esp-doc' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 20 } },
  };

  await controller.update(ctx);

  assert.deepEqual(ctx.body, { data: result });
  assert.deepEqual(ctx.body.data.movimiento, { id: 42, amount: 500 });
});

test('update con body vacío {} en data pasa {} como data', async (t) => {
  let dataReceived = null;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        dataReceived = params.data;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'esp-doc' },
    request: { body: { data: {} } },
    state: { user: { id: 20 } },
  };

  await controller.update(ctx);

  assert.deepEqual(dataReceived, {});
});

test('update preserva todos los parámetros ctx.params al hacer spread', async (t) => {
  let received;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        received = params;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'esp-doc', id: 'esp-doc', locale: 'es' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 20 } },
  };

  await controller.update(ctx);

  // Verifica que todos los parámetros originales se preserven
  assert.equal(received.documentId, 'esp-doc');
  assert.equal(received.id, 'esp-doc');
  assert.equal(received.locale, 'es');
  assert.deepEqual(received.data, { description: 'Actualizado' });
  assert.deepEqual(received.user, { id: 20 });
});
