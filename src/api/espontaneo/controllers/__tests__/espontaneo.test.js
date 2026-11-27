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

/* test('listado valida filtros y llama al servicio con página correcta', async (t) => {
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
}); */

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

/* test('listado pasa todos los filtros validados al servicio', async (t) => {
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
}); */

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
