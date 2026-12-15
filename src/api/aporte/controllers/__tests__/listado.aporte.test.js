const { test } = require('node:test');
const assert = require('node:assert/strict');
const aporteControllerFactory = require('../../../../../dist/src/api/aporte/controllers/aporte.js').default;
const { setGlobalStrapi } = require('./harness.js');

const APORTE_UID = 'api::aporte.aporte';

test('listado valida filtros y llama al servicio con página correcta', async (t) => {
  const mockResult = {
    results: [{ id: 1, documentId: 'aporte-1', description: 'Aporte 1' }],
    pagination: { page: 1, pageSize: 10, total: 1 },
  };
  let serviceCall;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => {
      assert.equal(uid, APORTE_UID);
      return {
        listado: async (page, filtros) => {
          serviceCall = { page, filtros };
          return mockResult;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  const ctx = {
    query: {
      page: '2',
      cuenta: 'cuenta-doc',
      desde: '2026-11-01',
      hasta: '2026-11-30',
    },
  };

  await controller.listado(ctx);

  assert.equal(ctx.body, mockResult);
  assert.equal(serviceCall.page, 2);
  assert.deepEqual(serviceCall.filtros, {
    cuenta: 'cuenta-doc',
    desde: new Date('2026-11-01T00:00:00'),
    hasta: new Date('2026-12-01T00:00:00'),
    orden: 'desc',
  });
});

test('listado convierte página 0 a 1 usando Math.max', async (t) => {
  let pageReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      listado: async (page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.listado({ query: { page: '0' } });

  assert.equal(pageReceived, 1);
});

test('listado usa página 1 como default cuando page no viene en query', async (t) => {
  let pageReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      listado: async (page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.listado({ query: {} });

  assert.equal(pageReceived, 1);
});

test('listado usa página 1 cuando page es undefined o null', async (t) => {
  let pageReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      listado: async (page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.listado({ query: { page: null } });

  assert.equal(pageReceived, 1);
});

test('listado convierte page string a número', async (t) => {
  let pageReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      listado: async (page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 5 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.listado({ query: { page: '5' } });

  assert.equal(pageReceived, 5);
  assert.strictEqual(typeof pageReceived, 'number');
});

test('listado devuelve el resultado del servicio directamente en ctx.body', async (t) => {
  const mockResult = {
    results: [
      { id: 1, documentId: 'aporte-1', description: 'Aporte 1' },
      { id: 2, documentId: 'aporte-2', description: 'Aporte 2' },
    ],
    pagination: { page: 1, pageSize: 10, total: 2 },
  };
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      listado: async () => mockResult,
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  const ctx = { query: { page: '1' } };
  await controller.listado(ctx);

  assert.deepEqual(ctx.body, mockResult);
  assert.equal(ctx.body.results.length, 2);
  assert.equal(ctx.body.pagination.page, 1);
});

test('listado pasa todos los filtros validados al servicio', async (t) => {
  let filtrosRecibidos;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      listado: async (page, filtros) => {
        filtrosRecibidos = filtros;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.listado({
    query: {
      page: '1',
      cuenta: 'cuenta-doc',
      desde: '2026-11-01',
      hasta: '2026-11-30',
    },
  });

  assert.ok(filtrosRecibidos);
  assert.deepEqual(filtrosRecibidos, {
    cuenta: 'cuenta-doc',
    desde: new Date('2026-11-01T00:00:00'),
    hasta: new Date('2026-12-01T00:00:00'),
    orden: 'desc',
  });
});

test('listado maneja página negativa convirtiéndola a 1', async (t) => {
  let pageReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      listado: async (page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.listado({ query: { page: '-5' } });

  assert.equal(pageReceived, 1);
});

test('listado maneja página muy grande correctamente', async (t) => {
  let pageReceived;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      listado: async (page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 999 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  await controller.listado({ query: { page: '999' } });

  assert.equal(pageReceived, 999);
});

test('listado con query vacía devuelve resultados de página 1 sin filtros', async (t) => {
  let serviceCall;
  const mockResult = {
    results: [{ id: 1, documentId: 'aporte-1' }],
    pagination: { page: 1, pageSize: 10, total: 1 },
  };
  const strapi = {
    contentType: () => ({}),
    service: (uid) => ({
      listado: async (page, filtros) => {
        serviceCall = { page, filtros };
        return mockResult;
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = aporteControllerFactory({ strapi });
  const ctx = { query: {} };
  await controller.listado(ctx);

  assert.equal(serviceCall.page, 1);
  assert.equal(ctx.body, mockResult);
});

