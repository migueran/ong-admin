const assert = require('node:assert/strict');
const CORRECCION_UID = 'api::correccion.correccion';
const MOVIMIENTO_UID = 'api::movimiento.movimiento';
const CUENTA_UID = 'api::cuenta.cuenta';
const DETALLE_UIDS = [
  'api::aporte.aporte',
  'api::espontaneo.espontaneo',
  'api::recibo.recibo',
  'api::pago.pago',
  CORRECCION_UID,
];

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

function makeCreateStrapi({ movements, associated } = {}) {
  const calls = { queries: [], creates: [] };
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          if (uid === MOVIMIENTO_UID) {
            return movements?.[params.where.documentId] ?? null;
          }
          return uid === associated ? { id: 55 } : null;
        },
      }),
    },
    documents: (uid) => {
      assert.equal(uid, CORRECCION_UID);
      return {
        create: async (params) => {
          calls.creates.push(params);
          return { documentId: 'correccion-doc' };
        },
      };
    },
  };
  return { calls, strapi };
}

module.exports = { setGlobalStrapi, makeCreateStrapi, CORRECCION_UID, MOVIMIENTO_UID, CUENTA_UID, DETALLE_UIDS };