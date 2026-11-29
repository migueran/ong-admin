const MOVIMIENTO_UID = 'api::movimiento.movimiento';
const CUENTA_UID = 'api::cuenta.cuenta';
const ORIGEN_UIDS = [
  'api::recibo.recibo',
  'api::aporte.aporte',
  'api::espontaneo.espontaneo',
  'api::correccion.correccion',
  'api::pago.pago',
];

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
  MOVIMIENTO_UID,
  CUENTA_UID,
  ORIGEN_UIDS,
  mockCoreCreate,
};