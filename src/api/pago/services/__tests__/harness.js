const PAGO_UID = 'api::pago.pago';
const MOVIMIENTO_UID = 'api::movimiento.movimiento';
const CUENTA_UID = 'api::cuenta.cuenta';
const PROVEEDOR_UID = 'api::proveedor.proveedor';
const DETALLE_UIDS = [
  'api::aporte.aporte',
  'api::espontaneo.espontaneo',
  'api::recibo.recibo',
  PAGO_UID,
  'api::correccion.correccion',
];
const POPULATE = ['proveedor', 'movimiento'];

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
  PAGO_UID,
  MOVIMIENTO_UID,
  CUENTA_UID,
  PROVEEDOR_UID,
  DETALLE_UIDS,
  POPULATE,
};