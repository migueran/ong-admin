import { factories } from '@strapi/strapi';
import { validarFiltrosListado } from '../../../utils/filtros-listado';

export default factories.createCoreController('api::pago.pago', ({ strapi }) => ({
  async listado(ctx) {
    const page = Math.max(1, Number(ctx.query.page) || 1);
    ctx.body = await strapi.service('api::pago.pago').listado(page, validarFiltrosListado(ctx.query));
  },

  async registrar(ctx) {
    const pago = await strapi.service('api::pago.pago').registrar(ctx.request.body ?? {}, ctx.state.user);
    ctx.status = 201;
    ctx.body = { data: pago };
  },

  async update(ctx) {
    // Pass user in params to service
    const params = {
      ...ctx.params,
      data: ctx.request.body?.data,
      user: ctx.state.user,
    };
    ctx.body = { data: await strapi.service('api::pago.pago').update(params) };
  },
}));
