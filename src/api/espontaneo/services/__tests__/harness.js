const ESPONTANEO_UID = 'api::espontaneo.espontaneo';
const MOVIMIENTO_UID = 'api::movimiento.movimiento';

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

module.exports = { setGlobalStrapi, ESPONTANEO_UID, MOVIMIENTO_UID }