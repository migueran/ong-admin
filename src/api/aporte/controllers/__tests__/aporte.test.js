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

test('registrar con body vacío {} pasa body vacío al servicio', async (t) => {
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
    request: { body: {} },
    state: { user: { id: 17 } },
  });

  assert.deepEqual(bodyReceived, {});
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
