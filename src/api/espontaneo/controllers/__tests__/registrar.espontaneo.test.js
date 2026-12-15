const { test } = require('node:test');
const assert = require('node:assert/strict');
const espontaneoControllerFactory = require('../../../../../dist/src/api/espontaneo/controllers/espontaneo.js').default;
const { setGlobalStrapi } = require('./harness.js');

const ESPONTANEO_UID = 'api::espontaneo.espontaneo';

test('registrar responde 201 con el espontáneo creado y pasa el usuario autenticado al servicio', async (t) => {
  const espontaneo = { documentId: 'esp-doc', description: 'Donativo', aportante: 'Juan' };
  let received;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => {
      assert.equal(uid, ESPONTANEO_UID);
      return {
        registrar: async (body, user) => {
          received = { body, user };
          return espontaneo;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    request: { body: { date: '2026-11-25T03:00:00.000Z', description: 'Donativo', aportante: 'Juan' } },
    state: { user: { id: 15 } },
  };

  await controller.registrar(ctx);

  assert.equal(ctx.status, 201);
  assert.deepEqual(ctx.body, { data: espontaneo });
  assert.deepEqual(received, {
    body: { date: '2026-11-25T03:00:00.000Z', description: 'Donativo', aportante: 'Juan' },
    user: { id: 15 },
  });
});

test('registrar envuelve la respuesta en { data: ... }', async (t) => {
  const espontaneo = { documentId: 'esp-doc' };
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async () => espontaneo,
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    request: { body: { date: '2026-11-25T03:00:00.000Z', description: 'Donativo' } },
    state: { user: { id: 15 } },
  };

  await controller.registrar(ctx);

  assert.deepEqual(ctx.body, { data: espontaneo });
});

test('registrar maneja body nulo o undefined usando {}', async (t) => {
  let bodyReceived = null;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async (body) => {
        bodyReceived = body;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    request: { body: null },
    state: { user: { id: 15 } },
  };

  await controller.registrar(ctx);

  assert.deepEqual(bodyReceived, {});
});

test('registrar maneja request.body undefined usando {}', async (t) => {
  let bodyReceived = null;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async (body) => {
        bodyReceived = body;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    request: { body: undefined },
    state: { user: { id: 15 } },
  };

  await controller.registrar(ctx);

  assert.deepEqual(bodyReceived, {});
});

test('registrar pasa el body exactamente tal cual se recibe', async (t) => {
  let bodyReceived = null;
  const bodyOriginal = {
    date: '2026-11-25T03:00:00.000Z',
    description: '  Donativo mensual  ',
    aportante: 'Juan Pérez',
    monto: 500,
  };
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async (body) => {
        bodyReceived = body;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    request: { body: bodyOriginal },
    state: { user: { id: 15 } },
  };

  await controller.registrar(ctx);

  assert.deepEqual(bodyReceived, bodyOriginal);
});

test('registrar pasa el usuario autenticado al servicio', async (t) => {
  let userReceived = null;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async (body, user) => {
        userReceived = user;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    request: { body: { description: 'Donativo' } },
    state: { user: { id: 15, email: 'user@example.com' } },
  };

  await controller.registrar(ctx);

  assert.deepEqual(userReceived, { id: 15, email: 'user@example.com' });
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

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    request: { body: { description: 'Donativo' } },
    state: { user: { id: 15 } },
  };

  await assert.rejects(
    controller.registrar(ctx),
    (err) => err === error
  );
});

test('registrar mantiene status 201 incluso si el servicio retorna un status anterior', async (t) => {
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async () => ({ documentId: 'esp-doc' }),
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    request: { body: { description: 'Donativo' } },
    state: { user: { id: 15 } },
    status: 200,
  };

  await controller.registrar(ctx);

  assert.equal(ctx.status, 201);
});

test('registrar con body vacío {} pasa body vacío al servicio', async (t) => {
  let bodyReceived = null;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      registrar: async (body) => {
        bodyReceived = body;
        return { documentId: 'esp-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    request: { body: {} },
    state: { user: { id: 15 } },
  };

  await controller.registrar(ctx);

  assert.deepEqual(bodyReceived, {});
});
