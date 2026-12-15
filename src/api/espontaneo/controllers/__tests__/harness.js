export function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}
