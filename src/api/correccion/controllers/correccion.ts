import { factories } from '@strapi/strapi';
import { validarFiltrosListado } from '../../../utils/filtros-listado';

const UID = 'api::correccion.correccion';

export default factories.createCoreController(UID, ({ strapi }) => ({
  async listado(ctx) {
    ctx.body = await strapi.service(UID).listado(Math.max(1, Number(ctx.query.page) || 1), validarFiltrosListado(ctx.query));
  },

  async movimientos(ctx) {
    ctx.body = { data: await strapi.service(UID).movimientos() };
  },

  async registrar(ctx) {
    ctx.status = 201;
    ctx.body = { data: await strapi.service(UID).registrar(ctx.request.body ?? {}, ctx.state.user) };
  },

  async cambiarCuenta(ctx) {
    const { cuenta } = ctx.request.body ?? {};
    ctx.body = { data: await strapi.service(UID).cambiarCuenta(ctx.params.documentId, cuenta) };
  },
}));
