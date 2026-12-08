const { test } = require('node:test');
const assert = require('node:assert/strict');
const pagoControllerFactory = require('../../../../../dist/src/api/pago/controllers/pago.js').default;

const PAGO_UID = 'api::pago.pago';

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  strapi.contentType ??= () => ({});
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

test('listado normaliza página, valida filtros y devuelve la respuesta del servicio', async (t) => {
  const result = { results: [{ documentId: 'pago-doc' }], pagination: { page: 1, total: 1 } };
  let received;
  const strapi = {
    service: (uid) => {
      assert.equal(uid, PAGO_UID);
      return {
        listado: async (page, filtros) => {
          received = { page, filtros };
          return result;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const controller = pagoControllerFactory({ strapi });
  const ctx = {
    query: {
      page: '0',
      cuenta: 'cuenta-doc',
      desde: '2026-11-01',
      hasta: '2026-11-30',
    },
  };

  await controller.listado(ctx);

  assert.equal(received.page, 1);
  assert.deepEqual(received.filtros, {
    cuenta: 'cuenta-doc',
    desde: new Date('2026-11-01T00:00:00'),
    hasta: new Date('2026-12-01T00:00:00'),
    orden: 'desc',
  });
  assert.equal(ctx.body, result);
});

// test('listado': página ausente, cero, negativa y string; filtros inválidos y errores del servicio.', async (t) => {});

test('registrar pasa body y usuario, responde 201 con el pago envuelto en data', async (t) => {
  const pago = { documentId: 'pago-doc' };
  let received;
  const strapi = {
    service: (uid) => {
      assert.equal(uid, PAGO_UID);
      return {
        registrar: async (body, user) => {
          received = { body, user };
          return pago;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const controller = pagoControllerFactory({ strapi });
  const ctx = {
    request: { body: null },
    state: { user: { id: 17 } },
    status: 200,
  };

  await controller.registrar(ctx);

  assert.deepEqual(received, { body: {}, user: { id: 17 } });
  assert.equal(ctx.status, 201);
  assert.deepEqual(ctx.body, { data: pago });
});

// test('registrar': body vacío/nulo, status `201`, formato de respuesta y errores.', async (t) => {});

test('update pasa parámetros, data y usuario al servicio y envuelve el resultado', async (t) => {
  const result = { documentId: 'pago-doc', description: 'Actualizado' };
  let received;
  const strapi = {
    service: (uid) => {
      assert.equal(uid, PAGO_UID);
      return {
        update: async (params) => {
          received = params;
          return result;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const controller = pagoControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'pago-doc', locale: 'es' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 17 } },
  };

  await controller.update(ctx);

  assert.deepEqual(received, {
    documentId: 'pago-doc',
    locale: 'es',
    data: { description: 'Actualizado' },
    user: { id: 17 },
  });
  assert.deepEqual(ctx.body, { data: result });
});

// test('update': preservación de parámetros originales, extracción de `body.data`, usuario, respuesta y errores.', async (t) => {});
