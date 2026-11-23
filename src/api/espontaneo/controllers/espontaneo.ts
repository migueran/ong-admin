import { factories } from '@strapi/strapi';
import { validarFiltrosListado } from '../../../utils/filtros-listado';

const UID = 'api::espontaneo.espontaneo';

export default factories.createCoreController(UID, ({ strapi }) => ({
  async listado(ctx) {
    ctx.body = await strapi.service(UID).listado(Math.max(1, Number(ctx.query.page) || 1), validarFiltrosListado(ctx.query));
  },

  async registrar(ctx) {
    ctx.status = 201;
    ctx.body = { data: await strapi.service(UID).registrar(ctx.request.body ?? {}, ctx.state.user) };
  },

  async update(ctx) {
    // Pass user in params to service
    const params = {
      ...ctx.params,
      data: ctx.request.body?.data,
      user: ctx.state.user,
    };
    ctx.body = { data: await strapi.service(UID).update(params) };
  },
}));
