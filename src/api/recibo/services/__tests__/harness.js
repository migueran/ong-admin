const RECIBO_UID = 'api::recibo.recibo';
const MOVIMIENTO_UID = 'api::movimiento.movimiento';
const CUENTA_UID = 'api::cuenta.cuenta';
const DETALLE_UIDS = [
  'api::aporte.aporte',
  'api::espontaneo.espontaneo',
  RECIBO_UID,
  'api::pago.pago',
  'api::correccion.correccion',
];
const POPULATE = ['movimiento'];

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  strapi.contentType ??= () => ({});
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

function mockCoreCreate(t, service, implementation) {
  const coreService = Object.getPrototypeOf(service);
  const originalCreate = coreService.create;
  coreService.create = implementation;
  t.after(() => {
    coreService.create = originalCreate;
  });
}

module.exports = {
  setGlobalStrapi,
  mockCoreCreate,
  RECIBO_UID,
  MOVIMIENTO_UID,
  CUENTA_UID,
  DETALLE_UIDS,
  POPULATE,
};