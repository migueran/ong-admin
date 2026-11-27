const { test } = require('node:test');
const assert = require('node:assert/strict');
const espontaneoControllerFactory = require('../../../../../dist/src/api/espontaneo/controllers/espontaneo.js').default;

const ESPONTANEO_UID = 'api::espontaneo.espontaneo';

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

test('listado valida filtros y llama al servicio con página correcta', async (t) => {
  const mockResult = {
    results: [
      { id: 1, documentId: 'esp-1', description: 'Donativo 1' },
    ],
    pagination: { page: 1, pageSize: 10, total: 1 },
  };
  
  let serviceCall = null;
  const strapi = {
    contentType: () => ({}),
    service: (uid) => {
      assert.equal(uid, ESPONTANEO_UID);
      return {
        listado: async (page, filtros) => {
          serviceCall = { page, filtros };
          return mockResult;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    query: {
      page: '2',
      fecha_desde: '2026-11-01',
      fecha_hasta: '2026-11-30',
      aportante: 'Juan',
    },
  };

  await controller.listado(ctx);

  assert.equal(ctx.body, mockResult);
  assert.equal(serviceCall.page, 2);
  // Verifica que se pasaron los filtros (validarFiltrosListado se encarga de validarlos)
  assert.deepEqual(serviceCall.filtros.fecha_desde, '2026-11-01');
  assert.deepEqual(serviceCall.filtros.fecha_hasta, '2026-11-30');
  assert.deepEqual(serviceCall.filtros.aportante, 'Juan');
});

test('listado convierte página 0 a 1 usando Math.max', async (t) => {
  let pageReceived = null;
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

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = { query: { page: '0' } };

  await controller.listado(ctx);

  assert.equal(pageReceived, 1);
});

test('listado usa página 1 como default cuando page no viene en query', async (t) => {
  let pageReceived = null;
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

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = { query: {} };

  await controller.listado(ctx);

  assert.equal(pageReceived, 1);
});

test('listado usa página 1 cuando page es undefined o null', async (t) => {
  let pageReceived = null;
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

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = { query: { page: null } };

  await controller.listado(ctx);

  assert.equal(pageReceived, 1);
});

test('listado convierte page string a número', async (t) => {
  let pageReceived = null;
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

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = { query: { page: '5' } };

  await controller.listado(ctx);

  assert.equal(pageReceived, 5);
  assert.strictEqual(typeof pageReceived, 'number');
});

test('listado devuelve el resultado del servicio directamente en ctx.body', async (t) => {
  const mockResult = {
    results: [
      { id: 1, documentId: 'esp-1', description: 'Donativo' },
      { id: 2, documentId: 'esp-2', description: 'Aporte' },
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

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = { query: { page: '1' } };

  await controller.listado(ctx);

  // Verifica que ctx.body sea el resultado directamente, NO envuelto en { data: ... }
  assert.deepEqual(ctx.body, mockResult);
  assert.equal(ctx.body.results.length, 2);
  assert.equal(ctx.body.pagination.page, 1);
});

test('listado pasa todos los filtros validados al servicio', async (t) => {
  let filtrosRecibidos = null;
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

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = {
    query: {
      page: '1',
      fecha_desde: '2026-11-01',
      fecha_hasta: '2026-11-30',
      aportante: 'Juan Pérez',
      description: 'Donativo',
    },
  };

  await controller.listado(ctx);

  // Verifica que se pasaron los filtros (validarFiltrosListado se encarga de procesarlos)
  assert.ok(filtrosRecibidos);
  assert.equal(filtrosRecibidos.fecha_desde, '2026-11-01');
  assert.equal(filtrosRecibidos.fecha_hasta, '2026-11-30');
  assert.equal(filtrosRecibidos.aportante, 'Juan Pérez');
  assert.equal(filtrosRecibidos.description, 'Donativo');
});

test('listado maneja página negativa convirtiéndola a 1', async (t) => {
  let pageReceived = null;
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

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = { query: { page: '-5' } };

  await controller.listado(ctx);

  assert.equal(pageReceived, 1);
});

test('listado maneja página muy grande correctamente', async (t) => {
  let pageReceived = null;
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

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = { query: { page: '999' } };

  await controller.listado(ctx);

  assert.equal(pageReceived, 999);
});

test('listado con query vacía devuelve resultados de página 1 sin filtros', async (t) => {
  let serviceCall = null;
  const mockResult = {
    results: [{ id: 1, documentId: 'esp-1' }],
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

  const controller = espontaneoControllerFactory({ strapi });
  const ctx = { query: {} };

  await controller.listado(ctx);

  assert.equal(serviceCall.page, 1);
  assert.equal(ctx.body, mockResult);
});
