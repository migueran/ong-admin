const { test } = require('node:test');
const assert = require('node:assert/strict');
const reciboControllerFactory = require('../../../../../dist/src/api/recibo/controllers/recibo.js').default;

const RECIBO_UID = 'api::recibo.recibo';

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  strapi.contentType ??= () => ({});
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

test('registrar pasa body y usuario y responde 201 con el recibo envuelto', async (t) => {
  const recibo = { documentId: 'recibo-doc' };
  let received;
  const strapi = {
    service: (uid) => {
      assert.equal(uid, RECIBO_UID);
      return {
        registrar: async (body, user) => {
          received = { body, user };
          return recibo;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);


  const controller = reciboControllerFactory({ strapi });
  const ctx = {
    request: { body: null },
    state: { user: { id: 17 } },
    status: 200,
  };
  
  await controller.registrar(ctx);
  
  assert.deepEqual(received, { body: {}, user: { id: 17 } });
  assert.equal(ctx.status, 201);
  assert.deepEqual(ctx.body, { data: recibo });
});

// test('registrar': body vacío/nulo, status `201`, formato y errores del servicio.', () => {});

// test('listado': página ausente, cero, negativa y string; filtros inválidos; errores del servicio.', () => {});

test('update pasa parámetros, data y usuario y envuelve el resultado', async (t) => {
  const result = { documentId: 'recibo-doc', description: 'Actualizado' };
  let received;
  const strapi = {
    service: (uid) => {
      assert.equal(uid, RECIBO_UID);
      return {
        update: async (params) => {
          received = params;
          return result;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const controller = reciboControllerFactory({ strapi });
  const ctx = {
    params: { documentId: 'recibo-doc', locale: 'es' },
    request: { body: { data: { description: 'Actualizado' } } },
    state: { user: { id: 17 } },
  };

  await controller.update(ctx);

  assert.deepEqual(received, {
    documentId: 'recibo-doc',
    locale: 'es',
    data: { description: 'Actualizado' },
    user: { id: 17 },
  });
  assert.deepEqual(ctx.body, { data: result });
});


// test('update': preservación de parámetros originales, extracción de `body.data`, usuario, respuesta y errores.', () => {});

