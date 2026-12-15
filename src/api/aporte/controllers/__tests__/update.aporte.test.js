const { test } = require('node:test');
const assert = require('node:assert/strict');
const aporteControllerFactory = require('../../../../../dist/src/api/aporte/controllers/aporte.js').default;
const { setGlobalStrapi } = require('./harness.js');

const APORTE_UID = 'api::aporte.aporte';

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

test('update envuelve la respuesta en { data: ... }', async (t) => {
  const result = { documentId: 'aporte-doc', description: 'Actualizado' };
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async () => result,
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'aporte-doc' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 17 } },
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
        return { documentId: 'aporte-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.update({
    params: { documentId: 'aporte-doc', extra: 'param' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 17 } },
  });

  assert.equal(received.documentId, 'aporte-doc');
  assert.equal(received.extra, 'param');
  assert.deepEqual(received.data, { description: 'Actualizado' });
  assert.deepEqual(received.user, { id: 17 });
});

test('update extrae data de ctx.request.body?.data correctamente', async (t) => {
  let dataReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        dataReceived = params.data;
        return { documentId: 'aporte-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.update({
    params: { documentId: 'aporte-doc' },
    request: { body: { data: { description: 'Nuevo', grupo: 'grupo-doc' } } },
    state: { user: { id: 17 } },
  });

  assert.deepEqual(dataReceived, { description: 'Nuevo', grupo: 'grupo-doc' });
});

test('update maneja body nulo o undefined pasando undefined como data', async (t) => {
  let dataReceived = 'NOT_SET';
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        dataReceived = params.data;
        return { documentId: 'aporte-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.update({
    params: { documentId: 'aporte-doc' },
    request: { body: null },
    state: { user: { id: 17 } },
  });

  assert.equal(dataReceived, undefined);
});

test('update maneja body.data undefined pasando undefined', async (t) => {
  let dataReceived = 'NOT_SET';
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        dataReceived = params.data;
        return { documentId: 'aporte-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.update({
    params: { documentId: 'aporte-doc' },
    request: { body: { data: undefined } },
    state: { user: { id: 17 } },
  });

  assert.equal(dataReceived, undefined);
});

test('update pasa el usuario autenticado al servicio', async (t) => {
  let userReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        userReceived = params.user;
        return { documentId: 'aporte-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.update({
    params: { documentId: 'aporte-doc' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 17, email: 'user@example.com', role: 'admin' } },
  });

  assert.deepEqual(userReceived, { id: 17, email: 'user@example.com', role: 'admin' });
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

  const controller = aporteControllerFactory({ strapi });
  await assert.rejects(
    controller.update({
      params: { documentId: 'aporte-doc' },
      request: { body: { data: { description: 'Actualizado' } } },
      state: { user: { id: 17 } },
    }),
    (err) => err === error
  );
});

test('update devuelve el resultado del servicio sin modificar', async (t) => {
  const result = {
    documentId: 'aporte-doc',
    description: 'Actualizado',
    grupo: { documentId: 'grupo-doc', name: 'Grupo' },
    movimiento: { id: 42, amount: 500 },
  };
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async () => result,
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'aporte-doc' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 17 } },
  };
  await controller.update(ctx);

  assert.deepEqual(ctx.body, { data: result });
  assert.deepEqual(ctx.body.data.movimiento, { id: 42, amount: 500 });
});

test('update con body vacío {} en data pasa {} como data', async (t) => {
  let dataReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        dataReceived = params.data;
        return { documentId: 'aporte-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.update({
    params: { documentId: 'aporte-doc' },
    request: { body: { data: {} } },
    state: { user: { id: 17 } },
  });

  assert.deepEqual(dataReceived, {});
});

test('update preserva todos los parámetros ctx.params al hacer spread', async (t) => {
  let received;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      update: async (params) => {
        received = params;
        return { documentId: 'aporte-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.update({
    params: { documentId: 'aporte-doc', id: 'aporte-id', locale: 'es' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 17 } },
  });

  assert.equal(received.documentId, 'aporte-doc');
  assert.equal(received.id, 'aporte-id');
  assert.equal(received.locale, 'es');
  assert.deepEqual(received.data, { description: 'Actualizado' });
  assert.deepEqual(received.user, { id: 17 });
});
