const { test } = require('node:test');
const assert = require('node:assert/strict');
const aporteControllerFactory = require('../../../../../dist/src/api/aporte/controllers/aporte.js').default;
const { setGlobalStrapi } = require('./harness.js');

const APORTE_UID = 'api::aporte.aporte';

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

test('registrar envuelve la respuesta en { data: ... }', async (t) => {
  const aporte = { documentId: 'aporte-doc' };
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async () => aporte,
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  const ctx = {
    request: { body: { grupo: 'grupo-doc', amount: 125.5 } },
    state: { user: { id: 17 } },
  };
  await controller.registrar(ctx);

  assert.deepEqual(ctx.body, { data: aporte });
});

test('registrar maneja body nulo o undefined usando {}', async (t) => {
  let bodyReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async (body) => {
        bodyReceived = body;
        return { documentId: 'aporte-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.registrar({
    request: { body: null },
    state: { user: { id: 17 } },
  });

  assert.deepEqual(bodyReceived, {});
});

test('registrar maneja request.body undefined usando {}', async (t) => {
  let bodyReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async (body) => {
        bodyReceived = body;
        return { documentId: 'aporte-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.registrar({
    request: { body: undefined },
    state: { user: { id: 17 } },
  });

  assert.deepEqual(bodyReceived, {});
});

test('registrar pasa el body exactamente tal cual se recibe', async (t) => {
  const bodyOriginal = {
    grupo: 'grupo-doc',
    description: '  Aporte mensual  ',
    amount: 125.5,
  };
  let bodyReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async (body) => {
        bodyReceived = body;
        return { documentId: 'aporte-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.registrar({
    request: { body: bodyOriginal },
    state: { user: { id: 17 } },
  });

  assert.deepEqual(bodyReceived, bodyOriginal);
});

test('registrar pasa el usuario autenticado al servicio', async (t) => {
  let userReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async (body, user) => {
        userReceived = user;
        return { documentId: 'aporte-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.registrar({
    request: { body: { description: 'Aporte' } },
    state: { user: { id: 17, email: 'user@example.com' } },
  });

  assert.deepEqual(userReceived, { id: 17, email: 'user@example.com' });
});

test('registrar propaga errores del servicio', async (t) => {
  const error = new Error('Service error');
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async () => {
        throw error;
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await assert.rejects(
    controller.registrar({
      request: { body: { description: 'Aporte' } },
      state: { user: { id: 17 } },
    }),
    (err) => err === error
  );
});

test('registrar mantiene status 201 incluso si el servicio retorna un status anterior', async (t) => {
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async () => ({ documentId: 'aporte-doc' }),
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  const ctx = {
    request: { body: { description: 'Aporte' } },
    state: { user: { id: 17 } },
    status: 200,
  };
  await controller.registrar(ctx);

  assert.equal(ctx.status, 201);
});
