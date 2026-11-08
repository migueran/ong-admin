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

  async cambiarCuenta(ctx) {
    const { documentId } = ctx.params;
    const { cuenta } = ctx.request.body ?? {};
    const pago = await strapi.service('api::pago.pago').cambiarCuenta(documentId, cuenta);
    ctx.body = { data: pago };
  },
}));
