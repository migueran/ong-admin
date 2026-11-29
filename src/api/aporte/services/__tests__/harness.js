const APORTE_UID = 'api::aporte.aporte';
const MOVIMIENTO_UID = 'api::movimiento.movimiento';
const GRUPO_UID = 'api::grupo.grupo';
const CUENTA_UID = 'api::cuenta.cuenta';

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}
module.exports = { APORTE_UID, MOVIMIENTO_UID, GRUPO_UID, CUENTA_UID, setGlobalStrapi };